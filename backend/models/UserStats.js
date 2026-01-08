import mongoose from 'mongoose';

const userStatsSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  
  // Points et niveau
  xp: {
    type: Number,
    default: 0
  },
  level: {
    type: Number,
    default: 1
  },
  
  // Badges débloqués
  badges: [{
    badgeId: String,
    unlockedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Streak (jours consécutifs)
  streak: {
    current: {
      type: Number,
      default: 0
    },
    longest: {
      type: Number,
      default: 0
    },
    lastActivity: Date
  },
  
  // Statistiques d'activité
  stats: {
    totalGenerations: {
      type: Number,
      default: 0
    },
    totalTrainings: {
      type: Number,
      default: 0
    },
    completedTrainings: {
      type: Number,
      default: 0
    },
    bestLoss: Number,
    bestPerplexity: Number,
    totalXpEarned: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Méthode pour calculer le niveau à partir de l'XP
userStatsSchema.methods.calculateLevel = function() {
  const xpThresholds = [0, 100, 500, 1500, 3000, 5000];
  let newLevel = 1;
  
  for (let i = 0; i < xpThresholds.length; i++) {
    if (this.xp >= xpThresholds[i]) {
      newLevel = i + 1;
    } else {
      break;
    }
  }
  
  return newLevel;
};

// Méthode pour obtenir l'XP requis pour le prochain niveau
userStatsSchema.methods.getXpForNextLevel = function() {
  const xpThresholds = [0, 100, 500, 1500, 3000, 5000];
  if (this.level >= xpThresholds.length) {
    return null; // Niveau max atteint
  }
  return xpThresholds[this.level];
};

// Méthode pour obtenir le nom du niveau
userStatsSchema.methods.getLevelName = function() {
  const levelNames = {
    1: 'Débutant',
    2: 'Apprenti',
    3: 'Expert',
    4: 'Maître',
    5: 'Légende',
    6: 'Titan'
  };
  return levelNames[this.level] || 'Inconnu';
};

// Méthode pour ajouter de l'XP
userStatsSchema.methods.addXp = async function(amount, reason = '') {
  const oldLevel = this.level;
  this.xp += amount;
  this.stats.totalXpEarned += amount;
  
  const newLevel = this.calculateLevel();
  const leveledUp = newLevel > oldLevel;
  
  if (leveledUp) {
    this.level = newLevel;
  }
  
  await this.save();
  
  return {
    xpGained: amount,
    newXp: this.xp,
    leveledUp,
    newLevel: this.level,
    levelName: this.getLevelName(),
    reason
  };
};

// Méthode pour mettre à jour le streak
userStatsSchema.methods.updateStreak = function() {
  const now = new Date();
  const lastActivity = this.streak.lastActivity;
  
  if (!lastActivity) {
    // Première activité
    this.streak.current = 1;
    this.streak.longest = 1;
    this.streak.lastActivity = now;
    return { streakIncreased: true, currentStreak: 1 };
  }
  
  const daysDiff = Math.floor((now - lastActivity) / (1000 * 60 * 60 * 24));
  
  if (daysDiff === 0) {
    // Même jour, pas de changement
    return { streakIncreased: false, currentStreak: this.streak.current };
  } else if (daysDiff === 1) {
    // Jour suivant, incrémenter le streak
    this.streak.current += 1;
    if (this.streak.current > this.streak.longest) {
      this.streak.longest = this.streak.current;
    }
    this.streak.lastActivity = now;
    return { streakIncreased: true, currentStreak: this.streak.current };
  } else {
    // Streak cassé
    this.streak.current = 1;
    this.streak.lastActivity = now;
    return { streakIncreased: false, currentStreak: 1, streakBroken: true };
  }
};

// Méthode pour débloquer un badge
userStatsSchema.methods.unlockBadge = async function(badgeId) {
  const alreadyUnlocked = this.badges.some(b => b.badgeId === badgeId);
  
  if (!alreadyUnlocked) {
    this.badges.push({ badgeId });
    await this.save();
    return { unlocked: true, badgeId };
  }
  
  return { unlocked: false, badgeId };
};

// Méthode pour vérifier les conditions de badges
userStatsSchema.methods.checkBadgeConditions = async function() {
  const unlockedBadges = [];
  
  // Définition des badges et leurs conditions
  const badgeDefinitions = [
    { id: 'first_step', condition: () => this.stats.totalGenerations >= 1 },
    { id: 'active', condition: () => this.stats.totalGenerations >= 10 },
    { id: 'fast', condition: () => this.stats.totalGenerations >= 50 },
    { id: 'scientist', condition: () => this.stats.totalTrainings >= 1 },
    { id: 'researcher', condition: () => this.stats.totalTrainings >= 3 },
    { id: 'elite', condition: () => this.stats.bestLoss && this.stats.bestLoss < 3.0 },
    { id: 'regular', condition: () => this.streak.current >= 7 },
    { id: 'legend', condition: () => this.level >= 5 }
  ];
  
  for (const badge of badgeDefinitions) {
    if (badge.condition()) {
      const result = await this.unlockBadge(badge.id);
      if (result.unlocked) {
        unlockedBadges.push(badge.id);
      }
    }
  }
  
  return unlockedBadges;
};

const UserStats = mongoose.model('UserStats', userStatsSchema);

export default UserStats;
