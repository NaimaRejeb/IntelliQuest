import { useState } from 'react';
import { useModelStore } from '../store/modelStore';
import useGamificationStore from '../store/gamificationStore';
import { modelService } from '../services/apiService';
import { gamificationService } from '../services/gamificationService';
import { Zap, Sparkles, Settings } from 'lucide-react';
import './TextGeneration.css';

export default function TextGeneration() {
  const [prompt, setPrompt] = useState('');
  const [parameters, setParameters] = useState({
    maxLength: 100,
    temperature: 0.7,
    topK: 50,
    topP: 0.95,
  });

  const currentGeneration = useModelStore((state) => state.currentGeneration);
  const addGeneration = useModelStore((state) => state.addGeneration);
  const isGenerating = useModelStore((state) => state.isGenerating);
  const setIsGenerating = useModelStore((state) => state.setIsGenerating);
  
  const { updateXp, unlockBadge } = useGamificationStore();

  const [error, setError] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setError('');
    setIsGenerating(true);

    try {
      const response = await modelService.generateText({
        prompt: prompt.trim(),
        parameters,
      });

      if (response.success) {
        addGeneration(response.generation);
        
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
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Erreur lors de la génération. Assurez-vous qu\'un modèle est entraîné.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleParameterChange = (name, value) => {
    setParameters({ ...parameters, [name]: parseFloat(value) });
  };

  return (
    <div className="text-generation">
      <div className="generation-header">
        <Sparkles size={48} className="header-icon" />
        <h1>Génération de Texte</h1>
        <p>Utilisez votre modèle GPT-2 personnalisé pour générer du texte</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="generation-container">
        <form onSubmit={handleGenerate} className="generation-form">
          <div className="form-group">
            <label htmlFor="prompt">
              <Zap size={18} />
              Prompt de départ
            </label>
            <textarea
              id="prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Entrez votre texte de départ ici..."
              rows={4}
              required
              disabled={isGenerating}
            />
          </div>

          <div className="advanced-section">
            <button
              type="button"
              className="btn-advanced"
              onClick={() => setShowAdvanced(!showAdvanced)}
            >
              <Settings size={18} />
              Paramètres avancés
            </button>

            {showAdvanced && (
              <div className="advanced-params">
                <div className="param-group">
                  <label>
                    Longueur maximale: {parameters.maxLength}
                    <span className="help-text">Nombre de tokens à générer</span>
                  </label>
                  <input
                    type="range"
                    min="20"
                    max="500"
                    step="10"
                    value={parameters.maxLength}
                    onChange={(e) => handleParameterChange('maxLength', e.target.value)}
                  />
                </div>

                <div className="param-group">
                  <label>
                    Température: {parameters.temperature}
                    <span className="help-text">
                      Créativité (0.1 = conservateur, 1.0 = créatif)
                    </span>
                  </label>
                  <input
                    type="range"
                    min="0.1"
                    max="2.0"
                    step="0.1"
                    value={parameters.temperature}
                    onChange={(e) => handleParameterChange('temperature', e.target.value)}
                  />
                </div>

                <div className="param-group">
                  <label>
                    Top-K: {parameters.topK}
                    <span className="help-text">Nombre de tokens candidats</span>
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    step="1"
                    value={parameters.topK}
                    onChange={(e) => handleParameterChange('topK', e.target.value)}
                  />
                </div>

                <div className="param-group">
                  <label>
                    Top-P: {parameters.topP}
                    <span className="help-text">Échantillonnage nucleus</span>
                  </label>
                  <input
                    type="range"
                    min="0.1"
                    max="1.0"
                    step="0.05"
                    value={parameters.topP}
                    onChange={(e) => handleParameterChange('topP', e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>

          <button type="submit" className="btn-generate" disabled={isGenerating}>
            {isGenerating ? (
              <>
                <div className="btn-spinner"></div>
                Génération en cours...
              </>
            ) : (
              <>
                <Sparkles size={18} />
                Générer
              </>
            )}
          </button>
        </form>

        {currentGeneration && (
          <div className="generation-result">
            <div className="result-header">
              <h2>Texte généré</h2>
              <button
                onClick={() => navigator.clipboard.writeText(currentGeneration.generatedText)}
                className="btn-copy"
              >
                Copier
              </button>
            </div>
            <div className="result-content">
              <div className="original-prompt">
                <strong>Prompt:</strong> {currentGeneration.prompt}
              </div>
              <div className="generated-text">{currentGeneration.generatedText}</div>
            </div>
            <div className="result-meta">
              <span>
                🕒 Généré le{' '}
                {new Date(currentGeneration.createdAt).toLocaleString('fr-FR')}
              </span>
              {currentGeneration.metadata?.tokensGenerated && (
                <span>📝 {currentGeneration.metadata.tokensGenerated} tokens</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
