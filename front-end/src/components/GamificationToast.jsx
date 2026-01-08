import { useEffect, useState } from 'react';
import useGamificationStore from '../store/gamificationStore';
import './GamificationToast.css';

export default function GamificationToast() {
  const [notifications, setNotifications] = useState([]);
  const { lastXpGain, lastBadge, userStats } = useGamificationStore();

  const getLevelName = (level) => {
    const levels = {
      1: 'Débutant',
      2: 'Apprenti',
      3: 'Expert',
      4: 'Maître',
      5: 'Légende',
      6: 'Titan'
    };
    return levels[level] || 'Débutant';
  };

  useEffect(() => {
    if (lastXpGain && userStats) {
      addNotification({
        type: 'xp',
        xpGained: lastXpGain.amount,
        totalXp: userStats.xp,
        level: userStats.level,
        levelName: getLevelName(userStats.level),
        reason: lastXpGain.reason,
        id: Date.now()
      });
    }
  }, [lastXpGain]);

  useEffect(() => {
    if (lastBadge) {
      addNotification({
        type: 'badge',
        message: `🏆 Nouveau badge débloqué!`,
        badgeName: lastBadge.name,
        badgeIcon: lastBadge.icon,
        id: Date.now()
      });
    }
  }, [lastBadge]);

  const addNotification = (notification) => {
    setNotifications(prev => [...prev, notification]);
    
    // Auto-remove after 5 seconds for detailed messages
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== notification.id));
    }, 5000);
  };

  return (
    <div className="gamification-toast-container">
      {notifications.map((notification) => (
        <div 
          key={notification.id} 
          className={`toast-notification toast-${notification.type}`}
        >
          {notification.type === 'xp' ? (
            <>
              <div className="toast-icon">🎉</div>
              <div className="toast-content">
                <div className="toast-title">Félicitations ! 🌟</div>
                <div className="toast-message">
                  Vous avez gagné <strong>{notification.xpGained} XP</strong>
                </div>
                <div className="toast-total">
                  Votre nouveau score : <strong>{notification.totalXp} XP</strong>
                </div>
                <div className="toast-level">
                  Tu es niveau <strong>{notification.level}</strong> - {notification.levelName}
                </div>
                <div className="toast-encouragement">
                  💪 Je suis fière de toi, continue à apprendre !
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="toast-icon toast-badge-icon">{notification.badgeIcon}</div>
              <div className="toast-content">
                <div className="toast-message">{notification.message}</div>
                <div className="toast-badge-name">{notification.badgeName}</div>
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );
}
