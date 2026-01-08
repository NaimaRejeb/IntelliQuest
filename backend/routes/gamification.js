import express from 'express';
import UserStats from '../models/UserStats.js';
import Achievement from '../models/Achievement.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Obtenir les stats de l'utilisateur
router.get('/stats', protect, async (req, res) => {
  try {
    let userStats = await UserStats.findOne({ user: req.user.id });
    
    // Créer les stats si elles n'existent pas
    if (!userStats) {
      userStats = new UserStats({ user: req.user.id });
      await userStats.save();
    }
    
    // Mettre à jour le streak
    const streakResult = userStats.updateStreak();
    if (streakResult.streakIncreased || streakResult.streakBroken) {
      await userStats.save();
    }
    
    // Calculer les infos de niveau
    const nextLevelXp = userStats.getXpForNextLevel();
    const currentLevelName = userStats.getLevelName();
    const progress = nextLevelXp ? ((userStats.xp / nextLevelXp) * 100).toFixed(1) : 100;
    
    res.json({
      ...userStats.toObject(),
      levelName: currentLevelName,
      nextLevelXp,
      progress,
      streakInfo: streakResult
    });
  } catch (error) {
    console.error('Error fetching user stats:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Ajouter de l'XP
router.post('/add-xp', protect, async (req, res) => {
  try {
    const { amount, reason } = req.body;
    
    let userStats = await UserStats.findOne({ user: req.user.id });
    
    if (!userStats) {
      userStats = new UserStats({ user: req.user.id });
      await userStats.save();
    }
    
    const result = await userStats.addXp(amount, reason);
    
    // Vérifier les badges
    const newBadges = await userStats.checkBadgeConditions();
    
    res.json({
      ...result,
      newBadges,
      totalXp: userStats.xp,
      currentLevel: userStats.level
    });
  } catch (error) {
    console.error('Error adding XP:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Obtenir tous les badges disponibles
router.get('/achievements', protect, async (req, res) => {
  try {
    const achievements = await Achievement.find({ hidden: false }).sort({ rarity: 1, category: 1 });
    const userStats = await UserStats.findOne({ user: req.user.id });
    
    const unlockedBadgeIds = userStats ? userStats.badges.map(b => b.badgeId) : [];
    
    const achievementsWithStatus = achievements.map(achievement => ({
      ...achievement.toObject(),
      unlocked: unlockedBadgeIds.includes(achievement.id),
      unlockedAt: userStats?.badges.find(b => b.badgeId === achievement.id)?.unlockedAt
    }));
    
    res.json(achievementsWithStatus);
  } catch (error) {
    console.error('Error fetching achievements:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Obtenir les badges de l'utilisateur
router.get('/badges', protect, async (req, res) => {
  try {
    const userStats = await UserStats.findOne({ user: req.user.id });
    
    if (!userStats) {
      return res.json([]);
    }
    
    const badgeIds = userStats.badges.map(b => b.badgeId);
    const achievements = await Achievement.find({ id: { $in: badgeIds } });
    
    const badgesWithDetails = userStats.badges.map(badge => {
      const achievement = achievements.find(a => a.id === badge.badgeId);
      return {
        ...badge.toObject(),
        ...achievement?.toObject()
      };
    });
    
    res.json(badgesWithDetails);
  } catch (error) {
    console.error('Error fetching badges:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Mettre à jour les stats d'activité
router.post('/update-stats', protect, async (req, res) => {
  try {
    const { type, value } = req.body;
    
    let userStats = await UserStats.findOne({ user: req.user.id });
    
    if (!userStats) {
      userStats = new UserStats({ user: req.user.id });
    }
    
    // Mettre à jour selon le type
    switch (type) {
      case 'generation':
        userStats.stats.totalGenerations += 1;
        await userStats.addXp(10, 'Génération de texte');
        break;
        
      case 'training_start':
        userStats.stats.totalTrainings += 1;
        await userStats.addXp(50, 'Entraînement lancé');
        break;
        
      case 'training_complete':
        userStats.stats.completedTrainings += 1;
        await userStats.addXp(200, 'Entraînement terminé');
        break;
        
      case 'loss':
        if (!userStats.stats.bestLoss || value < userStats.stats.bestLoss) {
          userStats.stats.bestLoss = value;
        }
        break;
        
      case 'perplexity':
        if (!userStats.stats.bestPerplexity || value < userStats.stats.bestPerplexity) {
          userStats.stats.bestPerplexity = value;
        }
        break;
    }
    
    await userStats.save();
    
    // Vérifier les badges
    const newBadges = await userStats.checkBadgeConditions();
    
    res.json({
      success: true,
      newBadges,
      stats: userStats.stats,
      xp: userStats.xp,
      level: userStats.level
    });
  } catch (error) {
    console.error('Error updating stats:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Obtenir le leaderboard (simple version)
router.get('/leaderboard', protect, async (req, res) => {
  try {
    const { category = 'xp', limit = 10 } = req.query;
    
    let sortField = {};
    
    switch (category) {
      case 'xp':
        sortField = { xp: -1 };
        break;
      case 'level':
        sortField = { level: -1, xp: -1 };
        break;
      case 'generations':
        sortField = { 'stats.totalGenerations': -1 };
        break;
      case 'trainings':
        sortField = { 'stats.completedTrainings': -1 };
        break;
      case 'streak':
        sortField = { 'streak.current': -1 };
        break;
      default:
        sortField = { xp: -1 };
    }
    
    const leaderboard = await UserStats.find()
      .populate('user', 'username')
      .sort(sortField)
      .limit(parseInt(limit));
    
    const formattedLeaderboard = leaderboard.map((stats, index) => ({
      rank: index + 1,
      username: stats.user?.username || 'Anonyme',
      level: stats.level,
      levelName: stats.getLevelName(),
      xp: stats.xp,
      badges: stats.badges.length,
      stats: stats.stats,
      streak: stats.streak.current,
      isCurrentUser: stats.user?._id.toString() === req.user.id
    }));
    
    res.json(formattedLeaderboard);
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

export default router;
