import express from 'express';
import axios from 'axios';
import { protect } from '../middleware/auth.js';
import Document from '../models/Document.js';
import QuizSession from '../models/QuizSession.js';
import UserStats from '../models/UserStats.js';

const router = express.Router();
const PYTHON_API_URL = process.env.PYTHON_API_URL || 'http://localhost:5001';

// =====================================================
// GESTION DES DOCUMENTS
// =====================================================

// Upload d'un PDF
router.post('/upload', protect, async (req, res) => {
  try {
    console.log('📤 Upload request received');
    console.log('User ID:', req.user?.id);
    console.log('Files:', req.files);
    
    if (!req.files || !req.files.file) {
      console.error('❌ No file in request');
      return res.status(400).json({
        success: false,
        error: 'Aucun fichier fourni'
      });
    }
    
    const FormData = (await import('form-data')).default;
    const formData = new FormData();
    
    // Générer un ID unique pour le document
    const docId = `doc_${req.user.id}_${Date.now()}`;
    console.log('📝 Document ID:', docId);
    
    // Transférer le fichier au backend Python
    formData.append('file', req.files.file.data, req.files.file.name);
    formData.append('userId', req.user.id);
    formData.append('docId', docId);
    
    console.log('🐍 Sending to Python backend:', `${PYTHON_API_URL}/api/rag/upload`);
    
    const response = await axios.post(
      `${PYTHON_API_URL}/api/rag/upload`,
      formData,
      { 
        headers: formData.getHeaders(),
        timeout: 60000 // 60 seconds timeout
      }
    );
    
    console.log('✅ Python backend response:', response.data);
    
    if (response.data.success) {
      // Sauvegarder dans MongoDB
      const document = new Document({
        userId: req.user.id,
        docId: docId,
        fileName: req.files.file.name,
        fileSize: req.files.file.size,
        chunksCount: response.data.chunks_count,
        status: 'ready'
      });
      
      await document.save();
      console.log('💾 Document saved to MongoDB');
      
      res.json({
        success: true,
        document: document,
        message: 'Document uploadé et indexé avec succès'
      });
    } else {
      res.status(500).json(response.data);
    }
  } catch (error) {
    console.error('❌ Erreur upload document:', error.message);
    if (error.response) {
      console.error('Python backend error:', error.response.data);
    }
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'upload',
      error: error.message
    });
  }
});

// Liste des documents de l'utilisateur
router.get('/documents', protect, async (req, res) => {
  try {
    const documents = await Document.find({ userId: req.user.id })
      .sort({ uploadedAt: -1 });
    
    // Mapper les champs pour correspondre au frontend
    const mappedDocuments = documents.map(doc => ({
      docId: doc.docId,
      fileName: doc.fileName,
      pages: doc.chunksCount || 0,
      chunksCount: doc.chunksCount || 0,
      uploadedAt: doc.uploadedAt,
      status: doc.status
    }));
    
    res.json({
      success: true,
      documents: mappedDocuments
    });
  } catch (error) {
    console.error('Erreur récupération documents:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des documents'
    });
  }
});

// Supprimer un document
router.delete('/documents/:docId', protect, async (req, res) => {
  try {
    const { docId } = req.params;
    
    // Vérifier que le document appartient à l'utilisateur
    const document = await Document.findOne({ docId, userId: req.user.id });
    
    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document non trouvé'
      });
    }
    
    // Supprimer du backend Python
    await axios.delete(`${PYTHON_API_URL}/api/rag/delete/${docId}`);
    
    // Supprimer de MongoDB
    await Document.deleteOne({ docId });
    
    res.json({
      success: true,
      message: 'Document supprimé avec succès'
    });
  } catch (error) {
    console.error('Erreur suppression document:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression'
    });
  }
});

// =====================================================
// INTERACTION RAG
// =====================================================

// Poser une question
router.post('/ask', protect, async (req, res) => {
  try {
    const { question, docIds } = req.body;
    
    const response = await axios.post(`${PYTHON_API_URL}/api/rag/ask`, {
      question,
      docIds
    });
    
    // +5 XP pour chaque question posée (atomic operation to avoid ParallelSaveError)
    const userStats = await UserStats.findOneAndUpdate(
      { user: req.user.id },
      { $inc: { xp: 5, questionsAsked: 1 }, $setOnInsert: { user: req.user.id } },
      { new: true, upsert: true }
    );
    
    // Vérifier si level up
    const xpForNextLevel = userStats.level * 100;
    let leveledUp = false;
    if (userStats.xp >= xpForNextLevel) {
      await UserStats.findOneAndUpdate(
        { user: req.user.id },
        { $inc: { level: 1 }, $set: { xp: userStats.xp - xpForNextLevel } }
      );
      leveledUp = true;
    }
    
    res.json({
      ...response.data,
      xpGained: 5,
      levelUp: leveledUp
    });
  } catch (error) {
    console.error('Erreur question RAG:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la question'
    });
  }
});

// Résumer des documents
router.post('/summarize', protect, async (req, res) => {
  try {
    const { docIds } = req.body;
    
    const response = await axios.post(`${PYTHON_API_URL}/api/rag/summarize`, {
      docIds
    });
    
    // +10 XP pour un résumé (atomic operation to avoid ParallelSaveError)
    const userStats = await UserStats.findOneAndUpdate(
      { user: req.user.id },
      { $inc: { xp: 10 }, $setOnInsert: { user: req.user.id } },
      { new: true, upsert: true }
    );
    
    // Vérifier si level up
    const xpForNextLevel = userStats.level * 100;
    let leveledUp = false;
    if (userStats.xp >= xpForNextLevel) {
      await UserStats.findOneAndUpdate(
        { user: req.user.id },
        { $inc: { level: 1 }, $set: { xp: userStats.xp - xpForNextLevel } }
      );
      leveledUp = true;
    }
    
    res.json({
      ...response.data,
      xpGained: 10,
      levelUp: leveledUp
    });
  } catch (error) {
    console.error('Erreur résumé:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du résumé'
    });
  }
});

// Clarifier un concept
router.post('/clarify', protect, async (req, res) => {
  try {
    const { concept, docIds } = req.body;
    
    const response = await axios.post(`${PYTHON_API_URL}/api/rag/clarify`, {
      concept,
      docIds
    });
    
    // +5 XP pour une clarification (atomic operation to avoid ParallelSaveError)
    let userStats = await UserStats.findOne({ user: req.user.id });
    if (!userStats) {
      userStats = await UserStats.create({ user: req.user.id });
    }
    
    const xpResult = userStats.addXp(5);
    await userStats.save();
    
    res.json({
      ...response.data,
      xpGained: 5,
      levelUp: xpResult.leveledUp
    });
  } catch (error) {
    console.error('Erreur clarification:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la clarification'
    });
  }
});

// =====================================================
// SYSTÈME DE QUIZ
// =====================================================

// Démarrer une session de quiz
router.post('/quiz/start', protect, async (req, res) => {
  try {
    const { docIds, difficulty, count } = req.body;
    
    console.log('📝 Démarrage quiz:', { docIds, difficulty, count });
    
    // Générer les questions via Python backend
    const response = await axios.post(`${PYTHON_API_URL}/api/rag/quiz/generate`, {
      docIds,
      difficulty: difficulty || 'facile',
      count: count || 5
    });
    
    console.log('📥 Réponse Python backend type:', typeof response.data);
    console.log('📥 Questions type:', typeof response.data.questions);
    
    if (!response.data.success) {
      return res.status(500).json(response.data);
    }
    
    // Parse questions if they come as a string
    let questions = response.data.questions;
    if (typeof questions === 'string') {
      console.log('⚠️ Questions reçues comme string, parsing...');
      try {
        questions = JSON.parse(questions);
      } catch (e) {
        console.error('Erreur parsing questions:', e);
        console.error('Raw questions:', questions);
        return res.status(500).json({
          success: false,
          message: 'Format de questions invalide'
        });
      }
    }
    
    console.log('✅ Questions parsed:', questions.length, 'questions');
    
    // Créer une session de quiz
    const quizSession = new QuizSession({
      userId: req.user.id,
      docIds: docIds,
      difficulty: difficulty || 'facile',
      questions: questions,
      totalQuestions: questions.length
    });
    
    await quizSession.save();
    console.log('✅ Quiz session sauvegardée:', quizSession._id);
    
    // Ne pas envoyer les bonnes réponses au frontend
    const questionsForClient = response.data.questions.map(q => ({
      id: q.id,
      type: q.type,
      difficulty: q.difficulty,
      question: q.question,
      options: q.options,
      xpReward: q.xpReward
    }));
    
    res.json({
      success: true,
      sessionId: quizSession._id,
      questions: questionsForClient,
      difficulty: difficulty,
      totalQuestions: quizSession.totalQuestions
    });
  } catch (error) {
    console.error('Erreur démarrage quiz:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du démarrage du quiz'
    });
  }
});

// Soumettre une réponse
router.post('/quiz/answer', protect, async (req, res) => {
  try {
    const { sessionId, questionId, answer } = req.body;
    
    const quizSession = await QuizSession.findById(sessionId);
    
    if (!quizSession || quizSession.userId.toString() !== req.user.id) {
      return res.status(404).json({
        success: false,
        message: 'Session non trouvée'
      });
    }
    
    // Trouver la question
    const question = quizSession.questions.find(q => q.id === questionId);
    
    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Question non trouvée'
      });
    }
    
    // Vérifier la réponse
    const isCorrect = answer === question.correctAnswer;
    
    // Enregistrer la réponse
    quizSession.answers.push({
      questionId: questionId,
      userAnswer: answer,
      isCorrect: isCorrect,
      answeredAt: new Date()
    });
    
    await quizSession.save();
    
    res.json({
      success: true,
      isCorrect: isCorrect,
      correctAnswer: question.correctAnswer,
      xpEarned: isCorrect ? question.xpReward : 0,
      feedback: isCorrect 
        ? "Excellente réponse ! ✅" 
        : "Incorrect. Réessayez ! ❌"
    });
  } catch (error) {
    console.error('Erreur soumission réponse:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la soumission'
    });
  }
});

// Terminer une session de quiz
router.post('/quiz/complete', protect, async (req, res) => {
  try {
    const { sessionId } = req.body;
    
    const quizSession = await QuizSession.findById(sessionId);
    
    if (!quizSession || quizSession.userId.toString() !== req.user.id) {
      return res.status(404).json({
        success: false,
        message: 'Session non trouvée'
      });
    }
    
    // Calculer le score
    const results = quizSession.calculateScore();
    
    // Marquer comme complétée
    quizSession.status = 'completed';
    quizSession.completedAt = new Date();
    await quizSession.save();
    
    // Ajouter l'XP à l'utilisateur (atomic operation to avoid ParallelSaveError)
    let userStats = await UserStats.findOne({ user: req.user.id });
    if (!userStats) {
      userStats = await UserStats.create({ user: req.user.id });
    }
    
    const xpResult = userStats.addXp(results.xpEarned);
    await userStats.save();
    
    // Déterminer le message de félicitation
    let congratsMessage = '';
    const percentage = results.score;
    
    if (percentage === 100) {
      congratsMessage = `🎉 PARFAIT ! Score parfait de ${results.correctAnswers}/${results.totalQuestions} !`;
    } else if (percentage >= 80) {
      congratsMessage = `🌟 EXCELLENT ! Vous avez réussi ${results.correctAnswers}/${results.totalQuestions} questions !`;
    } else if (percentage >= 60) {
      congratsMessage = `👍 BIEN JOUÉ ! Score de ${results.correctAnswers}/${results.totalQuestions}. Continuez !`;
    } else {
      congratsMessage = `💪 Continuez à apprendre ! ${results.correctAnswers}/${results.totalQuestions} correct.`;
    }
    
    // Message pour passer au niveau suivant
    let nextLevelMessage = '';
    if (quizSession.difficulty === 'facile' && percentage >= 70) {
      nextLevelMessage = '🚀 Bravo ! Vous êtes prêt pour le niveau INTERMÉDIAIRE !';
    } else if (quizSession.difficulty === 'intermediaire' && percentage >= 70) {
      nextLevelMessage = '🔥 Impressionnant ! Tentez le niveau DIFFICILE !';
    } else if (quizSession.difficulty === 'difficile' && percentage >= 70) {
      nextLevelMessage = '👑 MASTER ! Vous maîtrisez parfaitement ces documents !';
    }
    
    res.json({
      success: true,
      results: results,
      congratsMessage: congratsMessage,
      nextLevelMessage: nextLevelMessage,
      levelUp: xpResult.leveledUp,
      newLevel: xpResult.newLevel
    });
  } catch (error) {
    console.error('Erreur complétion quiz:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la complétion du quiz'
    });
  }
});

// Historique des quiz
router.get('/quiz/history', protect, async (req, res) => {
  try {
    const sessions = await QuizSession.find({ userId: req.user.id })
      .sort({ startedAt: -1 })
      .limit(20);
    
    res.json({
      success: true,
      sessions: sessions
    });
  } catch (error) {
    console.error('Erreur historique quiz:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de l\'historique'
    });
  }
});

export default router;
