import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTrainingStore } from '../store/trainingStore';
import { trainingService } from '../services/apiService';
import socketService from '../services/socketService';
import {
  ArrowLeft,
  Pause,
  Activity,
  TrendingDown,
  Clock,
  Layers,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import './TrainingMonitor.css';

export default function TrainingMonitor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentTraining = useTrainingStore((state) => state.currentTraining);
  const setCurrentTraining = useTrainingStore((state) => state.setCurrentTraining);
  const updateTrainingMetrics = useTrainingStore((state) => state.updateTrainingMetrics);
  const addTrainingLog = useTrainingStore((state) => state.addTrainingLog);
  const trainingLogs = useTrainingStore((state) => state.trainingLogs);
  const clearTrainingLogs = useTrainingStore((state) => state.clearTrainingLogs);

  const [lossHistory, setLossHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTraining();
    clearTrainingLogs();

    // Connect socket
    socketService.connect();
    socketService.joinTraining(id);

    // Listen to updates
    socketService.onTrainingUpdate((training) => {
      setCurrentTraining(training);
      if (training.metrics) {
        updateTrainingMetrics(id, training.metrics);
        if (training.metrics.loss) {
          setLossHistory((prev) => [
            ...prev,
            { step: training.metrics.currentStep, loss: training.metrics.loss },
          ]);
        }
      }
    });

    socketService.onTrainingLog(({ log }) => {
      addTrainingLog(log);
    });

    socketService.onTrainingComplete((training) => {
      setCurrentTraining(training);
    });

    return () => {
      socketService.offTrainingUpdate();
      socketService.offTrainingLog();
      socketService.offTrainingComplete();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadTraining = async () => {
    try {
      const response = await trainingService.getTraining(id);
      setCurrentTraining(response.training);

      // Load existing logs
      if (response.training.logs) {
        response.training.logs.forEach((log) => addTrainingLog(log));
      }
    } catch (error) {
      console.error('Error loading training:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStop = async () => {
    if (window.confirm('Êtes-vous sûr de vouloir arrêter cet entraînement ?')) {
      try {
        await trainingService.stopTraining(id);
      } catch (error) {
        console.error('Error stopping training:', error);
      }
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Chargement de l'entraînement...</p>
      </div>
    );
  }

  if (!currentTraining) {
    return (
      <div className="error-container">
        <AlertCircle size={48} />
        <p>Entraînement introuvable</p>
        <button onClick={() => navigate('/dashboard')} className="btn-primary">
          Retour au dashboard
        </button>
      </div>
    );
  }

  const metrics = currentTraining.metrics || {};
  const isRunning = currentTraining.status === 'running';

  return (
    <div className="training-monitor">
      <div className="monitor-header">
        <button onClick={() => navigate('/dashboard')} className="btn-back">
          <ArrowLeft size={20} />
          Retour
        </button>
        <div className="header-info">
          <h1>{currentTraining.modelName}</h1>
          <span className={`status-badge ${currentTraining.status}`}>
            {currentTraining.status}
          </span>
        </div>
        {isRunning && (
          <button onClick={handleStop} className="btn-stop">
            <Pause size={18} />
            Arrêter
          </button>
        )}
      </div>

      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-icon" style={{ background: '#667eea' }}>
            <Activity size={24} />
          </div>
          <div className="metric-content">
            <p className="metric-label">Progression</p>
            <p className="metric-value">{metrics.progress?.toFixed(1) || 0}%</p>
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${metrics.progress || 0}%` }}
              ></div>
            </div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ background: '#f59e0b' }}>
            <TrendingDown size={24} />
          </div>
          <div className="metric-content">
            <p className="metric-label">Loss</p>
            <p className="metric-value">{metrics.loss?.toFixed(4) || 'N/A'}</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ background: '#10b981' }}>
            <Clock size={24} />
          </div>
          <div className="metric-content">
            <p className="metric-label">Époque</p>
            <p className="metric-value">
              {Math.floor(metrics.currentEpoch || 0)} / {metrics.totalEpochs || 3}
            </p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ background: '#8b5cf6' }}>
            <Layers size={24} />
          </div>
          <div className="metric-content">
            <p className="metric-label">Steps</p>
            <p className="metric-value">
              {metrics.currentStep || 0} / {metrics.totalSteps || 0}
            </p>
          </div>
        </div>
      </div>

      {lossHistory.length > 0 && (
        <div className="chart-section">
          <h2>Évolution de la Loss</h2>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={lossHistory}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="step" label={{ value: 'Steps', position: 'insideBottom', offset: -5 }} />
                <YAxis label={{ value: 'Loss', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="loss"
                  stroke="#667eea"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="logs-section">
        <h2>Logs d'entraînement</h2>
        <div className="logs-container">
          {trainingLogs.length === 0 ? (
            <p className="empty-logs">Aucun log pour le moment...</p>
          ) : (
            trainingLogs.map((log, index) => (
              <div key={index} className={`log-entry ${log.level}`}>
                <span className="log-time">
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>
                <span className="log-message">{log.message}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
