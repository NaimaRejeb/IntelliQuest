import { useEffect } from 'react';
import useGamificationStore from '../store/gamificationStore';
import './XPNotification.css';

export default function XPNotification() {
  const { notifications, removeNotification } = useGamificationStore();

  useEffect(() => {
    // Auto-remove notifications after 5 seconds
    const timers = notifications.map((notification) =>
      setTimeout(() => removeNotification(notification.id), 5000)
    );

    return () => timers.forEach(clearTimeout);
  }, [notifications]);

  return (
    <div className="notifications-container">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`notification ${notification.type} ${notification.important ? 'important' : ''}`}
        >
          <span className="notification-icon">{notification.icon}</span>
          <span className="notification-message">{notification.message}</span>
          <button
            className="notification-close"
            onClick={() => removeNotification(notification.id)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
