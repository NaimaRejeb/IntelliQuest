import { useEffect, useState } from 'react';
import useGamificationStore from '../store/gamificationStore';
import { gamificationService } from '../services/gamificationService';
import './LevelProgress.css';

export default function LevelProgress({ compact = false }) {
  const { userStats, setUserStats } = useGamificationStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const stats = await gamificationService.getStats();
      setUserStats(stats);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="level-progress-loading">Chargement...</div>;
  }

  if (!userStats) {
    return null;
  }

  const { level, levelName, xp, nextLevelXp, progress } = userStats;

  if (compact) {
    return (
      <div className="level-progress-compact">
        <div className="level-badge">
          <span className="level-icon">🏆</span>
          <span className="level-number">{level}</span>
        </div>
        <div className="level-info">
          <span className="level-name">{levelName}</span>
          <div className="progress-bar-mini">
            <div
              className="progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="level-progress-card">
      <div className="level-header">
        <div className="level-icon-large">🏆</div>
        <div className="level-details">
          <h3>Niveau {level} - {levelName}</h3>
          <p className="xp-text">
            {xp} / {nextLevelXp || 'MAX'} XP
          </p>
        </div>
      </div>

      <div className="progress-bar-container">
        <div
          className="progress-bar-fill"
          style={{ width: `${progress}%` }}
        >
          <span className="progress-text">{progress}%</span>
        </div>
      </div>

      <div className="level-stats">
        <div className="stat-item">
          <span className="stat-icon">⚡</span>
          <span className="stat-value">{userStats.stats?.totalGenerations || 0}</span>
          <span className="stat-label">Générations</span>
        </div>
        <div className="stat-item">
          <span className="stat-icon">🚀</span>
          <span className="stat-value">{userStats.stats?.completedTrainings || 0}</span>
          <span className="stat-label">Entraînements</span>
        </div>
        <div className="stat-item">
          <span className="stat-icon">🔥</span>
          <span className="stat-value">{userStats.streak?.current || 0}</span>
          <span className="stat-label">Streak</span>
        </div>
      </div>
    </div>
  );
}
