import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import useGamificationStore from '../store/gamificationStore';
import { gamificationService } from '../services/gamificationService';
import { User, Mail, Trophy, Zap, Calendar, Award, TrendingUp, Target } from 'lucide-react';
import './UserProfile.css';

export default function UserProfile() {
  const { user } = useAuthStore();
  const { userStats, setUserStats } = useGamificationStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUserStats();
  }, []);

  const loadUserStats = async () => {
    try {
      const stats = await gamificationService.getStats();
      setUserStats(stats);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="profile-loading">Chargement du profil...</div>;
  }

  const stats = userStats || {};
  const levelName = stats.levelName || 'Débutant';
  const nextLevelXp = stats.nextLevelXp;
  const progressPercent = stats.progress || 0;

  return (
    <div className="user-profile">
      <div className="profile-header">
        <div className="profile-avatar-large">
          {user?.username?.[0]?.toUpperCase()}
        </div>
        <div className="profile-info">
          <h1>{user?.username}</h1>
          <div className="profile-email">
            <Mail size={16} />
            <span>{user?.email}</span>
          </div>
        </div>
      </div>

      <div className="profile-level-card">
        <div className="level-header">
          <div className="level-badge">
            <Trophy size={32} />
          </div>
          <div className="level-details">
            <h2>Niveau {stats.level || 1}</h2>
            <p className="level-name">{levelName}</p>
          </div>
        </div>
        <div className="level-progress">
          <div className="progress-bar-container">
            <div 
              className="progress-bar-fill" 
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="progress-text">
            {stats.xp || 0} / {nextLevelXp || 100} XP ({progressPercent}%)
          </div>
        </div>
      </div>

      <div className="profile-stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <Zap className="icon-primary" />
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.xp || 0}</div>
            <div className="stat-label">XP Total</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Target className="icon-success" />
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.stats?.totalGenerations || 0}</div>
            <div className="stat-label">Générations</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <TrendingUp className="icon-warning" />
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.stats?.completedTrainings || 0}</div>
            <div className="stat-label">Entraînements</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Award className="icon-badge" />
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.badges?.length || 0}</div>
            <div className="stat-label">Badges</div>
          </div>
        </div>
      </div>

      <div className="profile-activity">
        <h3>🔥 Activité</h3>
        <div className="activity-stats">
          <div className="activity-item">
            <Calendar size={20} />
            <div className="activity-content">
              <div className="activity-label">Streak Actuel</div>
              <div className="activity-value">{stats.streak?.current || 0} jours</div>
            </div>
          </div>
          <div className="activity-item">
            <Trophy size={20} />
            <div className="activity-content">
              <div className="activity-label">Plus Long Streak</div>
              <div className="activity-value">{stats.streak?.longest || 0} jours</div>
            </div>
          </div>
        </div>
      </div>

      {stats.stats?.bestLoss && (
        <div className="profile-achievements">
          <h3>🏆 Meilleures Performances</h3>
          <div className="achievements-grid">
            <div className="achievement-item">
              <span className="achievement-label">Meilleur Loss</span>
              <span className="achievement-value">{stats.stats.bestLoss.toFixed(3)}</span>
            </div>
            {stats.stats.bestPerplexity && (
              <div className="achievement-item">
                <span className="achievement-label">Meilleur Perplexity</span>
                <span className="achievement-value">{stats.stats.bestPerplexity.toFixed(2)}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
