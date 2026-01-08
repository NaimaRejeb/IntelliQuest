import { useEffect, useState } from 'react';
import useGamificationStore from '../store/gamificationStore';
import { gamificationService } from '../services/gamificationService';
import './BadgeCollection.css';

export default function BadgeCollection() {
  const { achievements, setAchievements } = useGamificationStore();
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchData();
  }, []);

  
  const fetchData = async () => {
    try {
      const achievementsData = await gamificationService.getAchievements();
      setAchievements(achievementsData);
    } catch (error) {
      console.error('Error fetching achievements:', error);
    } finally {
      setLoading(false);
    }
  };
  if (loading) {
    return <div className="badges-loading">Chargement des badges...</div>;
  }

  const filteredAchievements = filter === 'all' 
    ? achievements 
    : achievements.filter(a => a.category === filter);

  const unlockedCount = achievements.filter(a => a.unlocked).length;
  const totalCount = achievements.length;
  const completionRate = ((unlockedCount / totalCount) * 100).toFixed(0);

  return (
    <div className="badge-collection">
      <div className="collection-header">
        <h2>🏅 Collection de Badges</h2>
        <div className="collection-stats">
          <span className="badge-count">{unlockedCount} / {totalCount}</span>
          <div className="completion-bar">
            <div 
              className="completion-fill" 
              style={{ width: `${completionRate}%` }}
            />
          </div>
          <span className="completion-text">{completionRate}%</span>
        </div>
      </div>

      <div className="badge-filters">
        <button
          className={filter === 'all' ? 'active' : ''}
          onClick={() => setFilter('all')}
        >
          Tous
        </button>
        <button
          className={filter === 'generation' ? 'active' : ''}
          onClick={() => setFilter('generation')}
        >
          ✍️ Génération
        </button>
        <button
          className={filter === 'training' ? 'active' : ''}
          onClick={() => setFilter('training')}
        >
          🚀 Entraînement
        </button>
        <button
          className={filter === 'streak' ? 'active' : ''}
          onClick={() => setFilter('streak')}
        >
          🔥 Streak
        </button>
        <button
          className={filter === 'level' ? 'active' : ''}
          onClick={() => setFilter('level')}
        >
          🏆 Niveau
        </button>
      </div>

      <div className="badges-grid">
        {filteredAchievements.map((achievement) => (
          <div
            key={achievement.id}
            className={`badge-card ${achievement.unlocked ? 'unlocked' : 'locked'} ${achievement.rarity}`}
          >
            <div className="badge-icon">{achievement.icon}</div>
            <div className="badge-info">
              <h3 className="badge-name">{achievement.name}</h3>
              <p className="badge-description">{achievement.description}</p>
              {achievement.unlocked ? (
                <div className="badge-unlocked">
                  <span className="unlock-check">✓</span>
                  <span className="unlock-text">Débloqué</span>
                </div>
              ) : (
                <div className="badge-locked">
                  <span className="lock-icon">🔒</span>
                  <span className="lock-text">Non débloqué</span>
                </div>
              )}
              {achievement.xpReward > 0 && (
                <div className="badge-reward">
                  <span className="reward-icon">⚡</span>
                  <span>+{achievement.xpReward} XP</span>
                </div>
              )}
            </div>
            {achievement.rarity !== 'common' && (
              <div className={`rarity-badge ${achievement.rarity}`}>
                {achievement.rarity === 'rare' && '💠'}
                {achievement.rarity === 'epic' && '💎'}
                {achievement.rarity === 'legendary' && '👑'}
              </div>
            )}
          </div>
        ))}
      </div>

      {filteredAchievements.length === 0 && (
        <div className="no-badges">
          <p>Aucun badge dans cette catégorie</p>
        </div>
      )}
    </div>
  );
}


