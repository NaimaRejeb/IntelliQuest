import UserStats from '../models/UserStats.js';

/**
 * Met à jour les statistiques d'un utilisateur et ajoute les XP correspondants
 * @param {String} userId - ID de l'utilisateur
 * @param {String} type - Type d'activité (generation, training_start, training_complete, etc.)
 * @param {Object} value - Valeur optionnelle (pour loss, perplexity, etc.)
 * @returns {Object} Résultat avec les nouveaux badges, XP, etc.
 */
export const updateUserStats = async (userId, type, value = null) => {
  try {
    let userStats = await UserStats.findOne({ user: userId });
    
    if (!userStats) {
      userStats = new UserStats({ user: userId });
    }
    
    let xpGained = 0;
    let reason = '';
    
    // Mettre à jour selon le type
    switch (type) {
      case 'generation':
        userStats.stats.totalGenerations += 1;
        xpGained = 10;
        reason = 'Génération de texte';
        break;
        
      case 'training_start':
        userStats.stats.totalTrainings += 1;
        xpGained = 50;
        reason = 'Entraînement lancé';
        break;
        
      case 'training_complete':
        userStats.stats.completedTrainings += 1;
        xpGained = 200;
        reason = 'Entraînement terminé';
        break;
        
      case 'loss':
        if (value !== null && (!userStats.stats.bestLoss || value < userStats.stats.bestLoss)) {
          userStats.stats.bestLoss = value;
          xpGained = 100;
          reason = 'Nouveau meilleur loss';
        }
        break;
        
      case 'perplexity':
        if (value !== null && (!userStats.stats.bestPerplexity || value < userStats.stats.bestPerplexity)) {
          userStats.stats.bestPerplexity = value;
          xpGained = 100;
          reason = 'Nouvelle meilleure perplexité';
        }
        break;
    }
    
    // Ajouter l'XP si nécessaire
    let xpResult = null;
    if (xpGained > 0) {
      xpResult = await userStats.addXp(xpGained, reason);
    } else {
      await userStats.save();
    }
    
    // Vérifier les badges
    const newBadges = await userStats.checkBadgeConditions();
    
    return {
      success: true,
      xpGained,
      reason,
      newBadges,
      stats: userStats.stats,
      xp: userStats.xp,
      level: userStats.level,
      leveledUp: xpResult?.leveledUp || false,
      newLevel: xpResult?.newLevel || userStats.level
    };
  } catch (error) {
    console.error('Error updating user stats:', error);
    throw error;
  }
};

/**
 * Récupère ou initialise les statistiques d'un utilisateur
 * @param {String} userId - ID de l'utilisateur
 * @returns {Object} Statistiques de l'utilisateur
 */
export const getUserStats = async (userId) => {
  try {
    let userStats = await UserStats.findOne({ user: userId });
    
    if (!userStats) {
      userStats = new UserStats({ user: userId });
      await userStats.save();
    }
    
    return userStats;
  } catch (error) {
    console.error('Error fetching user stats:', error);
    throw error;
  }
};
