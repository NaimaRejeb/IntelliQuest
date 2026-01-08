import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useGamificationStore = create(
  persist(
    (set, get) => ({
      // État
      userStats: null,
      achievements: [],
      badges: [],
      leaderboard: [],
      notifications: [],
      lastXpGain: null,
      lastBadge: null,
      loading: false,
      error: null,

      // Actions
      setUserStats: (stats) => set({ userStats: stats }),
      
      setAchievements: (achievements) => set({ achievements }),
      
      setBadges: (badges) => set({ badges }),
      
      setLeaderboard: (leaderboard) => set({ leaderboard }),
      
      addNotification: (notification) => {
        const notifications = get().notifications;
        set({
          notifications: [
            ...notifications,
            { ...notification, id: Date.now(), timestamp: new Date() }
          ]
        });
        
        // Auto-supprimer après 5 secondes
        setTimeout(() => {
          get().removeNotification(notification.id || Date.now());
        }, 5000);
      },
      
      removeNotification: (id) => {
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id)
        }));
      },
      
      clearNotifications: () => set({ notifications: [] }),
      
      updateXp: async (xpGained, reason) => {
        const currentStats = get().userStats;
        if (currentStats) {
          // Mettre à jour temporairement pour feedback immédiat
          const tempStats = {
            ...currentStats,
            xp: currentStats.xp + xpGained
          };
          
          set({
            userStats: tempStats,
            lastXpGain: { amount: xpGained, reason, timestamp: Date.now() }
          });
          
          // Récupérer les vraies stats du serveur pour avoir les bonnes infos
          try {
            const gamificationService = (await import('../services/gamificationService')).gamificationService;
            const updatedStats = await gamificationService.getStats();
            set({ userStats: updatedStats });
          } catch (error) {
            console.error('Erreur lors de la récupération des stats:', error);
          }
        }
      },
      
      levelUp: (newLevel, levelName) => {
        const currentStats = get().userStats;
        if (currentStats) {
          set({
            userStats: {
              ...currentStats,
              level: newLevel
            }
          });
          
          // Notification de level up
          get().addNotification({
            type: 'level-up',
            message: `🎉 Niveau ${newLevel} atteint: ${levelName}!`,
            icon: '🏆',
            important: true
          });
        }
      },
      
      unlockBadge: (badgeId, badgeName, badgeIcon) => {
        // Mettre à jour lastBadge
        set({
          lastBadge: { id: badgeId, name: badgeName, icon: badgeIcon, timestamp: Date.now() }
        });
        
        // Notification de badge débloqué
        get().addNotification({
          type: 'badge',
          message: `Badge débloqué: ${badgeName}!`,
          icon: badgeIcon || '🏅',
          important: true
        });
      },
      
      setLoading: (loading) => set({ loading }),
      
      setError: (error) => set({ error }),
      
      reset: () => set({
        userStats: null,
        achievements: [],
        badges: [],
        leaderboard: [],
        notifications: [],
        loading: false,
        error: null
      })
    }),
    {
      name: 'gamification-storage',
      partialize: (state) => ({
        userStats: state.userStats,
        badges: state.badges
      })
    }
  )
);

export default useGamificationStore;
