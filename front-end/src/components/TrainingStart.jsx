import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTrainingStore } from '../store/trainingStore';
import useGamificationStore from '../store/gamificationStore';
import { trainingService } from '../services/apiService';
import { Play, Settings, Brain } from 'lucide-react';
import './TrainingStart.css';

export default function TrainingStart() {
  const navigate = useNavigate();
  const addTraining = useTrainingStore((state) => state.addTraining);
  const setCurrentTraining = useTrainingStore((state) => state.setCurrentTraining);
  const { updateXp, unlockBadge } = useGamificationStore();

  const [config, setConfig] = useState({
    modelName: 'GPT-2 Custom Model',
    numEpochs: 3,
    batchSize: 8,
    learningRate: 0.00005,
    maxLength: 128,
    nLayers: 6,
    nEmbd: 256,
    nHead: 4,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setConfig({
      ...config,
      [name]: type === 'number' ? parseFloat(value) : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await trainingService.startTraining({
        modelName: config.modelName,
        config,
      });

      if (response.success) {
        addTraining(response.training);
        setCurrentTraining(response.training);
        
        // Gérer la gamification automatique du backend
        if (response.gamification) {
          if (response.gamification.xpGained > 0) {
            updateXp(response.gamification.xpGained, response.gamification.reason);
          }
          
          // Vérifier les nouveaux badges
          if (response.gamification.newBadges && response.gamification.newBadges.length > 0) {
            response.gamification.newBadges.forEach(badgeId => {
              unlockBadge(badgeId);
            });
          }

          // Afficher un message si level up
          if (response.gamification.leveledUp) {
            console.log(`🎉 Nouveau niveau atteint: ${response.gamification.newLevel}!`);
          }
        }
        
        navigate(`/training/${response.training._id}`);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du démarrage de l\'entraînement');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="training-start">
      <div className="training-start-header">
        <Brain size={48} className="header-icon" />
        <h1>Nouvel Entraînement GPT-2</h1>
        <p>Configurez les paramètres de votre modèle personnalisé</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <form onSubmit={handleSubmit} className="training-form">
        <div className="form-section">
          <div className="section-title">
            <Settings size={20} />
            <h2>Configuration Générale</h2>
          </div>

          <div className="form-group">
            <label htmlFor="modelName">Nom du modèle</label>
            <input
              type="text"
              id="modelName"
              name="modelName"
              value={config.modelName}
              onChange={handleChange}
              required
              placeholder="Mon modèle GPT-2"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="numEpochs">
                Nombre d'époques
                <span className="help-text">Combien de fois parcourir les données</span>
              </label>
              <input
                type="number"
                id="numEpochs"
                name="numEpochs"
                value={config.numEpochs}
                onChange={handleChange}
                min="1"
                max="10"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="batchSize">
                Taille de batch
                <span className="help-text">Nombre d'exemples par batch</span>
              </label>
              <input
                type="number"
                id="batchSize"
                name="batchSize"
                value={config.batchSize}
                onChange={handleChange}
                min="1"
                max="32"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="learningRate">
              Taux d'apprentissage
              <span className="help-text">Vitesse d'apprentissage du modèle (5e-5 recommandé)</span>
            </label>
            <input
              type="number"
              id="learningRate"
              name="learningRate"
              value={config.learningRate}
              onChange={handleChange}
              step="0.000001"
              min="0.000001"
              max="0.001"
              required
            />
          </div>
        </div>

        <div className="form-section">
          <div className="section-title">
            <Brain size={20} />
            <h2>Architecture du Modèle</h2>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="nLayers">
                Nombre de couches
                <span className="help-text">Profondeur du réseau</span>
              </label>
              <input
                type="number"
                id="nLayers"
                name="nLayers"
                value={config.nLayers}
                onChange={handleChange}
                min="2"
                max="12"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="nEmbd">
                Dimension d'embedding
                <span className="help-text">Taille des vecteurs</span>
              </label>
              <input
                type="number"
                id="nEmbd"
                name="nEmbd"
                value={config.nEmbd}
                onChange={handleChange}
                min="128"
                max="768"
                step="64"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="nHead">
                Têtes d'attention
                <span className="help-text">Nombre de têtes d'attention</span>
              </label>
              <input
                type="number"
                id="nHead"
                name="nHead"
                value={config.nHead}
                onChange={handleChange}
                min="2"
                max="16"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="maxLength">
                Longueur maximale
                <span className="help-text">Longueur des séquences</span>
              </label>
              <input
                type="number"
                id="maxLength"
                name="maxLength"
                value={config.maxLength}
                onChange={handleChange}
                min="64"
                max="512"
                step="64"
                required
              />
            </div>
          </div>
        </div>

        <div className="form-actions">
          <button
            type="button"
            className="btn-cancel"
            onClick={() => navigate('/dashboard')}
            disabled={loading}
          >
            Annuler
          </button>
          <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? (
              <>
                <div className="btn-spinner"></div>
                Démarrage...
              </>
            ) : (
              <>
                <Play size={18} />
                Démarrer l'entraînement
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
