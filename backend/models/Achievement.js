import mongoose from 'mongoose';

const achievementSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  icon: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: ['generation', 'training', 'streak', 'level', 'special'],
    required: true
  },
  xpReward: {
    type: Number,
    default: 0
  },
  rarity: {
    type: String,
    enum: ['common', 'rare', 'epic', 'legendary'],
    default: 'common'
  },
  requirement: {
    type: {
      type: String,
      enum: ['generations', 'trainings', 'completedTrainings', 'loss', 'perplexity', 'streak', 'level']
    },
    count: Number,
    value: Number
  },
  hidden: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

const Achievement = mongoose.model('Achievement', achievementSchema);

// Initialiser les badges par défaut
export const initializeAchievements = async () => {
  const defaultAchievements = [
    {
      id: 'first_step',
      name: 'Premier Pas',
      description: 'Générer votre premier texte',
      icon: '🎯',
      category: 'generation',
      xpReward: 50,
      rarity: 'common',
      requirement: { type: 'generations', count: 1 }
    },
    {
      id: 'active',
      name: 'Actif',
      description: 'Générer 10 textes',
      icon: '🔥',
      category: 'generation',
      xpReward: 100,
      rarity: 'common',
      requirement: { type: 'generations', count: 10 }
    },
    {
      id: 'fast',
      name: 'Rapide',
      description: 'Générer 50 textes',
      icon: '⚡',
      category: 'generation',
      xpReward: 200,
      rarity: 'rare',
      requirement: { type: 'generations', count: 50 }
    },
    {
      id: 'prolific',
      name: 'Prolifique',
      description: 'Générer 100 textes',
      icon: '💫',
      category: 'generation',
      xpReward: 500,
      rarity: 'epic',
      requirement: { type: 'generations', count: 100 }
    },
    {
      id: 'scientist',
      name: 'Scientifique',
      description: 'Lancer votre premier entraînement',
      icon: '🚀',
      category: 'training',
      xpReward: 100,
      rarity: 'common',
      requirement: { type: 'trainings', count: 1 }
    },
    {
      id: 'researcher',
      name: 'Chercheur',
      description: 'Compléter 3 entraînements',
      icon: '🧪',
      category: 'training',
      xpReward: 300,
      rarity: 'rare',
      requirement: { type: 'completedTrainings', count: 3 }
    },
    {
      id: 'elite',
      name: 'Elite',
      description: 'Atteindre un loss inférieur à 3.0',
      icon: '💎',
      category: 'training',
      xpReward: 500,
      rarity: 'epic',
      requirement: { type: 'loss', value: 3.0 }
    },
    {
      id: 'perfectionist',
      name: 'Perfectionniste',
      description: 'Atteindre un loss inférieur à 2.0',
      icon: '👑',
      category: 'training',
      xpReward: 1000,
      rarity: 'legendary',
      requirement: { type: 'loss', value: 2.0 }
    },
    {
      id: 'regular',
      name: 'Régulier',
      description: 'Maintenir un streak de 7 jours',
      icon: '📅',
      category: 'streak',
      xpReward: 300,
      rarity: 'rare',
      requirement: { type: 'streak', count: 7 }
    },
    {
      id: 'dedicated',
      name: 'Dévoué',
      description: 'Maintenir un streak de 30 jours',
      icon: '🔥',
      category: 'streak',
      xpReward: 1000,
      rarity: 'epic',
      requirement: { type: 'streak', count: 30 }
    },
    {
      id: 'legend',
      name: 'Légende',
      description: 'Atteindre le niveau 5',
      icon: '🏆',
      category: 'level',
      xpReward: 500,
      rarity: 'legendary',
      requirement: { type: 'level', count: 5 }
    },
    {
      id: 'titan',
      name: 'Titan',
      description: 'Atteindre le niveau 6',
      icon: '⭐',
      category: 'level',
      xpReward: 1000,
      rarity: 'legendary',
      requirement: { type: 'level', count: 6 }
    }
  ];

  for (const achievement of defaultAchievements) {
    await Achievement.findOneAndUpdate(
      { id: achievement.id },
      achievement,
      { upsert: true, new: true }
    );
  }

  console.log('✅ Achievements initialized');
};

export default Achievement;
