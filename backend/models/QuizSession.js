import mongoose from 'mongoose';

const quizSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  docIds: [{
    type: String,
    required: true
  }],
  difficulty: {
    type: String,
    enum: ['facile', 'intermediaire', 'difficile'],
    required: true
  },
  questions: [{
    id: String,
    question: String,
    type: String,
    options: [String],
    correctAnswer: Number,
    context: String,
    xpReward: Number
  }],
  answers: [{
    questionId: String,
    userAnswer: Number,
    isCorrect: Boolean,
    answeredAt: Date
  }],
  status: {
    type: String,
    enum: ['in_progress', 'completed', 'abandoned'],
    default: 'in_progress'
  },
  score: {
    type: Number,
    default: 0
  },
  totalQuestions: {
    type: Number,
    default: 0
  },
  correctAnswers: {
    type: Number,
    default: 0
  },
  xpEarned: {
    type: Number,
    default: 0
  },
  startedAt: {
    type: Date,
    default: Date.now
  },
  completedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Méthode pour calculer le score
quizSessionSchema.methods.calculateScore = function() {
  this.correctAnswers = this.answers.filter(a => a.isCorrect).length;
  this.score = Math.round((this.correctAnswers / this.totalQuestions) * 100);
  
  // Calculer XP gagné
  this.xpEarned = this.answers
    .filter(a => a.isCorrect)
    .reduce((total, answer) => {
      const question = this.questions.find(q => q.id === answer.questionId);
      return total + (question ? question.xpReward : 0);
    }, 0);
  
  return {
    score: this.score,
    correctAnswers: this.correctAnswers,
    totalQuestions: this.totalQuestions,
    xpEarned: this.xpEarned
  };
};

export default mongoose.model('QuizSession', quizSessionSchema);
