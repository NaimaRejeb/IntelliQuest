import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Sparkles, Swords, Rocket, Search, Skull } from 'lucide-react';
import './DungeonMaster.css';

const DungeonMaster = () => {
  const [adventureStarted, setAdventureStarted] = useState(false);
  const [genre, setGenre] = useState('fantasy');
  const [story, setStory] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [customAction, setCustomAction] = useState('');
  const [loading, setLoading] = useState(false);
  const [totalXP, setTotalXP] = useState(0);
  
  const PYTHON_API_URL = import.meta.env.VITE_PYTHON_API_URL || 'http://localhost:5001/api';

  const genres = [
    { id: 'fantasy', name: '⚔️ Fantasy', icon: Swords, color: '#8b5cf6' },
    { id: 'scifi', name: '🚀 Science-Fiction', icon: Rocket, color: '#06b6d4' },
    { id: 'mystery', name: '🔍 Mystère', icon: Search, color: '#f59e0b' },
    { id: 'horror', name: '💀 Horreur', icon: Skull, color: '#dc2626' }
  ];

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return { headers: { 'Authorization': `Bearer ${token}` } };
  };

  const startAdventure = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${PYTHON_API_URL}/dungeon/start`, 
        { genre },
        getAuthHeaders()
      );
      
      setStory([{ type: 'narrative', text: res.data.story }]);
      setSuggestions(res.data.suggestions);
      setAdventureStarted(true);
    } catch (error) {
      console.error('❌ Erreur:', error);
      alert('Erreur lors du démarrage de l\'aventure');
    } finally {
      setLoading(false);
    }
  };

  const takeAction = async (action) => {
    setLoading(true);
    
    // Ajouter l'action du joueur à l'histoire
    const playerAction = { type: 'action', text: action };
    setStory(prev => [...prev, playerAction]);
    
    try {
      // Construire le contexte complet
      const context = story.map(s => s.text).join('\n\n');
      
      const res = await axios.post(`${PYTHON_API_URL}/dungeon/action`,
        { context, action },
        getAuthHeaders()
      );
      
      // Ajouter la continuation à l'histoire
      const continuation = { type: 'narrative', text: res.data.continuation };
      setStory(prev => [...prev, continuation]);
      setSuggestions(res.data.suggestions);
      setTotalXP(prev => prev + (res.data.xpGained || 0));
      setCustomAction('');
      
    } catch (error) {
      console.error('❌ Erreur:', error);
      alert('Erreur lors de l\'action');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomAction = () => {
    if (customAction.trim()) {
      takeAction(customAction);
    }
  };

  if (!adventureStarted) {
    return (
      <div className="dungeon-master">
        <div className="dm-welcome">
          <h1>
            <Sparkles size={40} />
            AI Dungeon Master
          </h1>
          <p>Prêt pour une aventure générée par l'IA ?</p>
          
          <div className="genre-selector">
            <h2>Choisis ton univers :</h2>
            <div className="genre-grid">
              {genres.map(g => {
                const Icon = g.icon;
                return (
                  <button
                    key={g.id}
                    className={`genre-card ${genre === g.id ? 'selected' : ''}`}
                    onClick={() => setGenre(g.id)}
                    style={{ borderColor: genre === g.id ? g.color : '#333' }}
                  >
                    <Icon size={32} color={g.color} />
                    <span>{g.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button 
            className="start-btn"
            onClick={startAdventure}
            disabled={loading}
          >
            {loading ? '🎲 Génération en cours...' : '🎮 Commencer l\'Aventure'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="dungeon-master">
      <div className="dm-header">
        <h1>
          <Sparkles size={24} />
          AI Dungeon Master
        </h1>
        <div className="dm-stats">
          <span className="dm-xp">⭐ {totalXP} XP</span>
          <span className="dm-genre">{genres.find(g => g.id === genre)?.name}</span>
        </div>
      </div>

      <div className="dm-story">
        {story.map((entry, index) => (
          <div 
            key={index} 
            className={`story-entry ${entry.type}`}
          >
            {entry.type === 'narrative' ? (
              <p>📖 {entry.text}</p>
            ) : (
              <p>
                <strong>➤ Tu décides de :</strong> {entry.text}
              </p>
            )}
          </div>
        ))}
        
        {loading && (
          <div className="story-entry narrative loading">
            <p>🎲 Le Dungeon Master prépare la suite...</p>
          </div>
        )}
      </div>

      {!loading && (
        <div className="dm-actions">
          <h3>Que fais-tu ?</h3>
          
          <div className="action-suggestions">
            {suggestions.map((suggestion, index) => (
              <button
                key={index}
                className="action-btn"
                onClick={() => takeAction(suggestion)}
              >
                {suggestion}
              </button>
            ))}
          </div>

          <div className="custom-action">
            <input
              type="text"
              placeholder="Ou écris ta propre action..."
              value={customAction}
              onChange={(e) => setCustomAction(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleCustomAction()}
            />
            <button onClick={handleCustomAction} disabled={!customAction.trim()}>
              ✨ Agir
            </button>
          </div>
        </div>
      )}

      <button 
        className="restart-btn"
        onClick={() => {
          setAdventureStarted(false);
          setStory([]);
          setTotalXP(0);
        }}
      >
        🔄 Nouvelle Aventure
      </button>
    </div>
  );
};

export default DungeonMaster;
