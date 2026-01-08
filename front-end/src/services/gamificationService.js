import api from './api';

export const gamificationService = {
  // Obtenir les stats de l'utilisateur
  getStats: async () => {
    const response = await api.get('/gamification/stats');
    return response.data;
  },

  // Ajouter de l'XP
  addXp: async (amount, reason) => {
    const response = await api.post('/gamification/add-xp', { amount, reason });
    return response.data;
  },

  // Obtenir tous les achievements
  getAchievements: async () => {
    const response = await api.get('/gamification/achievements');
    return response.data;
  },

  // Obtenir les badges de l'utilisateur
  getBadges: async () => {
    const response = await api.get('/gamification/badges');
    return response.data;
  },

  // Mettre à jour les stats d'activité
  updateStats: async (type, value) => {
    const response = await api.post('/gamification/update-stats', { type, value });
    return response.data;
  },

  // Obtenir le leaderboard
  getLeaderboard: async (category = 'xp', limit = 10) => {
    const response = await api.get(`/gamification/leaderboard?category=${category}&limit=${limit}`);
    return response.data;
  }
};
