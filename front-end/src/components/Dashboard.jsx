import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { useTrainingStore } from '../store/trainingStore';
import { useModelStore } from '../store/modelStore';
import { trainingService, modelService } from '../services/apiService';
import LevelProgress from './LevelProgress';
import { Link } from 'react-router-dom';
import useGamificationStore from '../store/gamificationStore';
import { gamificationService } from '../services/gamificationService';
import {
  Brain,
  Play,
  Clock,
  CheckCircle,
  XCircle,
  TrendingUp,
  Zap,
} from 'lucide-react';
import './Dashboard.css';

export default function Dashboard() {
  const user = useAuthStore((state) => state.user);
  const trainings = useTrainingStore((state) => state.trainings);
  const setTrainings = useTrainingStore((state) => state.setTrainings);
  const generations = useModelStore((state) => state.generations);
  const setGenerations = useModelStore((state) => state.setGenerations);
  const { userStats, badges, setBadges } = useGamificationStore();
  const [loading, setLoading] = useState(true);

  // Fonction de chargement des trainings et generations
  const loadDashboardData = async () => {
    try {
      const [trainingsRes, generationsRes] = await Promise.all([
        trainingService.getTrainings(),
        modelService.getGenerations(),
      ]);
      setTrainings(trainingsRes.trainings);
      setGenerations(generationsRes.generations);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rafraîchir les badges à chaque changement d'XP global
  useEffect(() => {
    const refreshBadges = async () => {
      try {
        const newBadges = await gamificationService.getBadges();
        setBadges(newBadges);
      } catch (e) {
        // ignore
      }
    };
    if (userStats && userStats.xp !== undefined) {
      refreshBadges();
    }
  }, [userStats?.xp, setBadges]);

  const stats = {
    totalTrainings: trainings.length,
    activeTrainings: trainings.filter((t) => t.status === 'running').length,
    completedTrainings: trainings.filter((t) => t.status === 'completed').length,
    totalGenerations: generations.length,
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'running':
        return <Play className="status-icon running" />;
      case 'completed':
        return <CheckCircle className="status-icon completed" />;
      case 'failed':
        return <XCircle className="status-icon failed" />;
      default:
        return <Clock className="status-icon pending" />;
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Chargement du dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          <p>Bienvenue, {user?.username}!</p>
        </div>
        <div className="header-actions">
          <Link to="/training" className="btn-action">
            <Play size={18} />
            Nouvel entraînement
          </Link>
          <Link to="/generate" className="btn-action btn-secondary">
            <Zap size={18} />
            Générer du texte
          </Link>
        </div>
      </div>

      {/* Level Progress Card */}
      <div className="dashboard-level">
        <LevelProgress />
      </div>

      <div className="dashboard-stats">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#667eea' }}>
            <Brain size={24} />
          </div>
          <div className="stat-content">
            <p className="stat-label">Total Entraînements</p>
            <p className="stat-value">{stats.totalTrainings}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#f59e0b' }}>
            <Play size={24} />
          </div>
          <div className="stat-content">
            <p className="stat-label">En cours</p>
            <p className="stat-value">{stats.activeTrainings}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#10b981' }}>
            <CheckCircle size={24} />
          </div>
          <div className="stat-content">
            <p className="stat-label">Terminés</p>
            <p className="stat-value">{stats.completedTrainings}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#8b5cf6' }}>
            <TrendingUp size={24} />
          </div>
          <div className="stat-content">
            <p className="stat-label">Générations</p>
            <p className="stat-value">{stats.totalGenerations}</p>
          </div>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="section">
          <div className="section-header">
            <h2>Entraînements récents</h2>
            <Link to="/training" className="link">
              Voir tout
            </Link>
          </div>

          {trainings.length === 0 ? (
            <div className="empty-state">
              <Brain size={48} />
              <p>Aucun entraînement pour le moment</p>
              <Link to="/training" className="btn-primary">
                Commencer un entraînement
              </Link>
            </div>
          ) : (
            <div className="training-list">
              {trainings.slice(0, 5).map((training) => (
                <Link
                  key={training._id}
                  to={`/training/${training._id}`}
                  className="training-item"
                >
                  <div className="training-info">
                    {getStatusIcon(training.status)}
                    <div>
                      <h3>{training.modelName}</h3>
                      <p className="training-date">{formatDate(training.createdAt)}</p>
                    </div>
                  </div>
                  <div className="training-metrics">
                    {training.metrics?.progress !== undefined && (
                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{ width: `${training.metrics.progress}%` }}
                        ></div>
                      </div>
                    )}
                    <span className={`status-badge ${training.status}`}>
                      {training.status}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="section">
          <div className="section-header">
            <h2>Générations récentes</h2>
            <Link to="/generate" className="link">
              Voir tout
            </Link>
          </div>

          {generations.length === 0 ? (
            <div className="empty-state">
              <Zap size={48} />
              <p>Aucune génération pour le moment</p>
              <Link to="/generate" className="btn-primary">
                Générer du texte
              </Link>
            </div>
          ) : (
            <div className="generation-list">
              {generations.slice(0, 3).map((gen) => (
                <div key={gen._id} className="generation-item">
                  <div className="generation-header">
                    <strong>Prompt:</strong> {gen.prompt}
                  </div>
                  <p className="generation-text">{gen.generatedText}</p>
                  <span className="generation-date">{formatDate(gen.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
