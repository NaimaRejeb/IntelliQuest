import { useState, useEffect } from 'react';
import { Trophy, Target, Brain, Zap, CheckCircle, XCircle, Award } from 'lucide-react';
import axios from 'axios';
import useGamificationStore from '../store/gamificationStore';
import './QuizMode.css';

const QuizMode = () => {
  const [documents, setDocuments] = useState([]);
  const [selectedDocs, setSelectedDocs] = useState([]);
  const [difficulty, setDifficulty] = useState('facile');
  const [quizStarted, setQuizStarted] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [showFeedback, setShowFeedback] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const { updateXp } = useGamificationStore();

  // Configure axios avec le token (optionnel pour le moment)
  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    if (token) {
      return {
        headers: {
          Authorization: `Bearer ${token}`
        }
      };
    }
    return {}; // Pas de headers si pas de token
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      const res = await axios.get('http://localhost:5001/api/rag/documents', getAuthHeaders());
      console.log('📥 Réponse API complète:', res.data);
      console.log('📚 Documents reçus:', res.data.documents);
      
      // Vérifier chaque document
      res.data.documents?.forEach((doc, index) => {
        console.log(`Document ${index}:`, {
          docId: doc.docId,
          fileName: doc.fileName,
          pages: doc.pages,
          chunksCount: doc.chunksCount
        });
      });
      
      setDocuments(res.data.documents || []);
    } catch (error) {
      console.error('❌ Erreur chargement documents:', error);
      console.error('Détails erreur:', error.response?.data);
      if (error.response?.status === 401) {
        alert('❌ Session expirée. Veuillez vous reconnecter.');
      } else {
        alert('❌ Erreur lors du chargement des documents: ' + (error.response?.data?.error || error.message));
      }
    }
  };

  const toggleDocSelection = (docId) => {
    if (selectedDocs.includes(docId)) {
      setSelectedDocs(selectedDocs.filter(id => id !== docId));
    } else {
      setSelectedDocs([...selectedDocs, docId]);
    }
  };

  const startQuiz = async () => {
    if (selectedDocs.length === 0) {
      alert('Veuillez sélectionner au moins un document');
      return;
    }

    console.log('🚀 Démarrage quiz avec:', {
      docIds: selectedDocs,
      difficulty: difficulty,
      count: 5
    });

    setLoading(true);

    try {
      const res = await axios.post('http://localhost:5001/api/rag/quiz/start', {
        docIds: selectedDocs,
        difficulty: difficulty,
        count: 5
      }, getAuthHeaders());

      console.log('📥 Réponse quiz/start:', res.data);

      if (res.data.success) {
        setQuestions(res.data.questions);
        setSessionId(res.data.sessionId);
        setQuizStarted(true);
        setCurrentQuestionIndex(0);
        setAnswers([]);
        setQuizCompleted(false);
      } else {
        alert('❌ ' + (res.data.error || 'Erreur inconnue'));
      }
    } catch (error) {
      console.error('❌ Erreur démarrage quiz:', error);
      console.error('Détails:', error.response?.data);
      alert('❌ Erreur lors du démarrage du quiz: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (selectedAnswer === null) {
      alert('Veuillez sélectionner une réponse');
      return;
    }

    const currentQuestion = questions[currentQuestionIndex];

    try {
      const res = await axios.post('http://localhost:5001/api/rag/quiz/answer', {
        sessionId: sessionId,
        questionId: currentQuestion.id,
        answer: selectedAnswer,
        correctAnswer: currentQuestion.correctAnswer  // Ajouter la bonne réponse
      }, getAuthHeaders());

      const newAnswer = {
        questionId: currentQuestion.id,
        userAnswer: selectedAnswer,
        isCorrect: res.data.isCorrect,
        correctAnswer: res.data.correctAnswer,
        xpEarned: res.data.xpEarned,
        feedback: res.data.feedback
      };

      setAnswers([...answers, newAnswer]);
      setShowFeedback(true);

      // Attendre 2 secondes avant de passer à la question suivante
      setTimeout(() => {
        if (currentQuestionIndex < questions.length - 1) {
          setCurrentQuestionIndex(currentQuestionIndex + 1);
          setSelectedAnswer(null);
          setShowFeedback(false);
        } else {
          completeQuiz();
        }
      }, 2000);
    } catch (error) {
      console.error('Erreur soumission réponse:', error);
    }
  };

  const completeQuiz = async () => {
    try {
      const res = await axios.post('http://localhost:5001/api/rag/quiz/complete', {
        sessionId: sessionId,
        answers: answers,
        totalQuestions: questions.length  // Envoyer le nombre total de questions
      }, getAuthHeaders());

      if (res.data.success) {
        setResults({
          ...res.data.results,
          correctAnswers: res.data.results.correct,
          totalQuestions: res.data.results.total,
          congratsMessage: res.data.congratsMessage,
          nextLevelMessage: res.data.nextLevelMessage,
          levelUp: res.data.levelUp,
          newLevel: res.data.newLevel
        });
        setQuizCompleted(true);

        // Déclencher notification XP pour le quiz complet
        if (res.data.results.xpEarned) {
          const difficultyText = difficulty === 'facile' ? 'Facile' : difficulty === 'intermediaire' ? 'Intermédiaire' : 'Difficile';
          updateXp(res.data.results.xpEarned, `Quiz ${difficultyText}`);
        }

        // Correction : forcer le rafraîchissement des stats globales après le quiz
        try {
          const { gamificationService } = await import('../services/gamificationService');
          const stats = await gamificationService.getStats();
          const { setUserStats } = await import('../store/gamificationStore');
          setUserStats.getState()(stats); // zustand: setUserStats est une action du store
        } catch (err) {
          console.error('Erreur de rafraîchissement des stats globales après quiz:', err);
        }
      }
    } catch (error) {
      console.error('Erreur complétion quiz:', error);
    }
  };

  const restartQuiz = () => {
    setQuizStarted(false);
    setQuestions([]);
    setCurrentQuestionIndex(0);
    setSelectedAnswer(null);
    setAnswers([]);
    setShowFeedback(false);
    setSessionId(null);
    setQuizCompleted(false);
    setResults(null);
  };

  const getDifficultyColor = (diff) => {
    switch (diff) {
      case 'facile': return '#10b981';
      case 'intermediaire': return '#f59e0b';
      case 'difficile': return '#ef4444';
      default: return '#6366f1';
    }
  };

  const getDifficultyIcon = (diff) => {
    switch (diff) {
      case 'facile': return '🌱';
      case 'intermediaire': return '🔥';
      case 'difficile': return '💎';
      default: return '🎯';
    }
  };

  if (!quizStarted) {
    return (
      <div className="quiz-mode">
        <div className="quiz-header">
          <h1>🎯 Mode Quiz Gamifié</h1>
          <p>Testez vos connaissances et gagnez des XP !</p>
        </div>

        <div className="quiz-setup">
          <div className="setup-section">
            <h2>📚 Sélectionnez vos Documents</h2>
            <div className="documents-grid">
              {documents.length === 0 ? (
                <p className="no-docs">Aucun document disponible. Uploadez des PDFs dans la section RAG !</p>
              ) : (
                documents.map((doc) => (
                  <div
                    key={doc.docId}
                    className={`doc-card ${selectedDocs.includes(doc.docId) ? 'selected' : ''}`}
                    onClick={() => toggleDocSelection(doc.docId)}
                  >
                    <div className="doc-icon">📄</div>
                    <div className="doc-name">{doc.fileName || doc.docId || 'Document sans nom'}</div>
                    <div className="doc-info">{doc.pages || 0} pages</div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="setup-section">
            <h2>🎚️ Choisissez le Niveau de Difficulté</h2>
            <div className="difficulty-selector">
              <div
                className={`difficulty-card ${difficulty === 'facile' ? 'selected' : ''}`}
                onClick={() => setDifficulty('facile')}
              >
                <div className="diff-icon">🌱</div>
                <h3>Facile</h3>
                <p>Questions simples</p>
                <div className="xp-info">10 XP par question</div>
              </div>

              <div
                className={`difficulty-card ${difficulty === 'intermediaire' ? 'selected' : ''}`}
                onClick={() => setDifficulty('intermediaire')}
              >
                <div className="diff-icon">🔥</div>
                <h3>Intermédiaire</h3>
                <p>Compréhension approfondie</p>
                <div className="xp-info">25 XP par question</div>
              </div>

              <div
                className={`difficulty-card ${difficulty === 'difficile' ? 'selected' : ''}`}
                onClick={() => setDifficulty('difficile')}
              >
                <div className="diff-icon">💎</div>
                <h3>Difficile</h3>
                <p>Analyse et synthèse</p>
                <div className="xp-info">50 XP par question</div>
              </div>
            </div>
          </div>

          <button
            className="start-quiz-btn"
            onClick={startQuiz}
            disabled={selectedDocs.length === 0 || loading}
          >
            {loading ? '⏳ Génération du quiz...' : '🚀 Démarrer le Quiz'}
          </button>
        </div>
      </div>
    );
  }

  if (quizCompleted && results) {
    const percentage = results.score;
    const isPerfect = percentage === 100;
    const isExcellent = percentage >= 80;
    const isGood = percentage >= 60;

    return (
      <div className="quiz-mode">
        <div className="quiz-results">
          <div className={`results-header ${isPerfect ? 'perfect' : isExcellent ? 'excellent' : isGood ? 'good' : 'needs-improvement'}`}>
            <div className="results-icon">
              {isPerfect ? '🏆' : isExcellent ? '🌟' : isGood ? '👍' : '💪'}
            </div>
            <h1>Quiz Terminé !</h1>
          </div>

          <div className="results-stats">
            <div className="stat-card">
              <div className="stat-icon">🎯</div>
              <div className="stat-value">{results.score}%</div>
              <div className="stat-label">Score</div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">✅</div>
              <div className="stat-value">{results.correctAnswers}/{results.totalQuestions}</div>
              <div className="stat-label">Réponses Correctes</div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">⚡</div>
              <div className="stat-value">+{results.xpEarned}</div>
              <div className="stat-label">XP Gagnés</div>
            </div>
          </div>

          <div className="congrats-message">
            <h2>{results.congratsMessage}</h2>
            {results.nextLevelMessage && (
              <p className="next-level">{results.nextLevelMessage}</p>
            )}
            {results.levelUp && (
              <div className="level-up-banner">
                🎉 LEVEL UP ! Niveau {results.newLevel} atteint ! 🎉
              </div>
            )}
          </div>

          <div className="results-actions">
            <button className="btn-secondary" onClick={restartQuiz}>
              🔄 Nouveau Quiz
            </button>
            {difficulty === 'facile' && (
              <button
                className="btn-primary"
                onClick={() => {
                  setDifficulty('intermediaire');
                  restartQuiz();
                }}
              >
                🚀 Passer au Niveau Intermédiaire
              </button>
            )}
            {difficulty === 'intermediaire' && (
              <button
                className="btn-primary"
                onClick={() => {
                  setDifficulty('difficile');
                  restartQuiz();
                }}
              >
                🔥 Passer au Niveau Difficile
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;
  const currentAnswer = answers.find(a => a.questionId === currentQuestion.id);

  return (
    <div className="quiz-mode">
      <div className="quiz-container">
        {/* Progress Bar */}
        <div className="quiz-progress">
          <div className="progress-info">
            <span>Question {currentQuestionIndex + 1}/{questions.length}</span>
            <span style={{ color: getDifficultyColor(difficulty) }}>
              {getDifficultyIcon(difficulty)} {difficulty.toUpperCase()}
            </span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }}></div>
          </div>
        </div>

        {/* Question */}
        <div className="question-card">
          <h2 className="question-text">{currentQuestion.question}</h2>

          <div className="options-list">
            {currentQuestion.options.map((option, index) => (
              <div
                key={index}
                className={`option ${selectedAnswer === index ? 'selected' : ''} ${
                  showFeedback
                    ? index === currentAnswer.correctAnswer
                      ? 'correct'
                      : selectedAnswer === index
                      ? 'incorrect'
                      : ''
                    : ''
                }`}
                onClick={() => !showFeedback && setSelectedAnswer(index)}
              >
                <div className="option-label">{String.fromCharCode(65 + index)}</div>
                <div className="option-text">{option}</div>
                {showFeedback && index === currentAnswer.correctAnswer && (
                  <CheckCircle className="option-icon correct-icon" size={24} />
                )}
                {showFeedback && selectedAnswer === index && index !== currentAnswer.correctAnswer && (
                  <XCircle className="option-icon incorrect-icon" size={24} />
                )}
              </div>
            ))}
          </div>

          {showFeedback && (
            <div className={`feedback ${currentAnswer.isCorrect ? 'correct' : 'incorrect'}`}>
              <div className="feedback-icon">
                {currentAnswer.isCorrect ? '✅' : '❌'}
              </div>
              <div className="feedback-text">
                <strong>{currentAnswer.feedback}</strong>
                {currentAnswer.isCorrect && (
                  <p>+{currentAnswer.xpEarned} XP gagnés ! 🎉</p>
                )}
              </div>
            </div>
          )}

          {!showFeedback && (
            <button
              className="submit-answer-btn"
              onClick={submitAnswer}
              disabled={selectedAnswer === null}
            >
              Valider la Réponse
            </button>
          )}
        </div>

        {/* Score actuel */}
        <div className="current-score">
          <div className="score-item">
            <Zap size={20} />
            <span>Bonnes réponses: {answers.filter(a => a.isCorrect).length}/{answers.length}</span>
          </div>
          <div className="score-item">
            <Award size={20} />
            <span>XP accumulés: {answers.reduce((sum, a) => sum + a.xpEarned, 0)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuizMode;
