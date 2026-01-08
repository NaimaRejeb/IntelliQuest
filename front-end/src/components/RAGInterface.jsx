import { useState, useEffect } from 'react';
import { Upload, FileText, Trash2, MessageSquare, BookOpen, HelpCircle, Sparkles, FileSearch } from 'lucide-react';
import axios from 'axios';
import useGamificationStore from '../store/gamificationStore';
import './RAGInterface.css';

const RAGInterface = () => {
  const [documents, setDocuments] = useState([]);
  const [selectedDocs, setSelectedDocs] = useState([]);
  const [mode, setMode] = useState('question'); // question, summary, clarify
  const [input, setInput] = useState('');
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  //const [useGPT2, setUseGPT2] = useState(true); // Toggle pour reformulation GPT-2
  
  const { updateXp } = useGamificationStore();

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
  const PYTHON_API_URL = import.meta.env.VITE_PYTHON_API_URL || 'http://localhost:5001/api';

  // Configurer axios avec le token
  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      headers: {
        Authorization: `Bearer ${token}`
      }
    };
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      const token = localStorage.getItem('token');
      console.log('🔑 Token présent:', !!token);
      
      const res = await axios.get(`${PYTHON_API_URL}/rag/documents`, getAuthHeaders());
      console.log('📄 Documents reçus:', res.data.documents);
      console.log('📋 IDs des documents:', res.data.documents.map(d => d.docId || d.id));
      setDocuments(res.data.documents || []);
    } catch (error) {
      console.error('Erreur chargement documents:', error);
      if (error.response?.status === 401) {
        alert('❌ Session expirée. Veuillez vous reconnecter.');
      } else {
        console.error('Détails erreur:', error.response?.data);
      }
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      alert('Seuls les fichiers PDF sont acceptés');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    
    // Récupérer l'utilisateur connecté
    const user = JSON.parse(localStorage.getItem('user'));
    const userId = user?._id || user?.id;
    
    // Générer un ID unique pour le document
    const docId = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    
    formData.append('userId', userId);
    formData.append('docId', docId);

    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`${PYTHON_API_URL}/rag/upload`, formData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}`
        }
      });

      if (res.data.success) {
        alert('✅ Document uploadé et indexé avec succès !');
        loadDocuments();
      }
    } catch (error) {
      console.error('Erreur upload:', error);
      const errorMsg = error.response?.data?.error || error.message;
      alert(`❌ Erreur lors de l'upload: ${errorMsg}`);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteDoc = async (docId) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) return;

    try {
      await axios.delete(`${PYTHON_API_URL}/rag/documents/${docId}`, getAuthHeaders());
      alert('✅ Document supprimé');
      loadDocuments();
      setSelectedDocs(selectedDocs.filter(id => id !== docId));
    } catch (error) {
      console.error('Erreur suppression:', error);
      alert('❌ Erreur lors de la suppression');
    }
  };

  const toggleDocSelection = (docId) => {
    console.log('🔄 Toggle selection pour ID:', docId);
    if (selectedDocs.includes(docId)) {
      setSelectedDocs(selectedDocs.filter(id => id !== docId));
    } else {
      setSelectedDocs([...selectedDocs, docId]);
    }
    console.log('📋 Docs sélectionnés:', selectedDocs);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (mode !== 'summary' && !input.trim()) {
      alert('Veuillez saisir votre question/concept');
      return;
    }

    if (selectedDocs.length === 0) {
      alert('Veuillez sélectionner au moins un document');
      return;
    }

    setLoading(true);
    setResponse(null);

    try {
      let res;
      console.log('🚀 Envoi requête:', { mode, endpoint: API_URL });
      
      if (mode === 'question') {
        // Appeler le backend Node.js qui gère les XP
        const endpoint = `${API_URL}/rag/ask`;
        console.log('📡 Endpoint:', endpoint);
        res = await axios.post(endpoint, {
          question: input,
          docIds: selectedDocs
        }, getAuthHeaders());
        setResponse({
          type: 'answer',
          content: res.data.answer,
          sources: res.data.sources || [],
          confidence: res.data.confidence,
          xpGained: res.data.xpGained
        });
        // Déclencher notification XP
        if (res.data.xpGained) {
          updateXp(res.data.xpGained, 'Question RAG');
        }
      } else if (mode === 'summary') {
        res = await axios.post(`${API_URL}/rag/summarize`, {
          docIds: selectedDocs
        }, getAuthHeaders());
        setResponse({
          type: 'summary',
          content: res.data.summary,
          xpGained: res.data.xpGained
        });
        // Déclencher notification XP
        if (res.data.xpGained) {
          updateXp(res.data.xpGained, 'Résumé RAG');
        }
      } else if (mode === 'clarify') {
        res = await axios.post(`${API_URL}/rag/clarify`, {
          concept: input,
          docIds: selectedDocs
        }, getAuthHeaders());
        setResponse({
          type: 'clarification',
          content: res.data.clarification,
          xpGained: res.data.xpGained
        });
        // Déclencher notification XP
        if (res.data.xpGained) {
          updateXp(res.data.xpGained, 'Clarification RAG');
        }
      }
      console.log('✅ Réponse reçue:', res.data);
    } catch (error) {
      console.error('❌ Erreur complète:', error);
      console.error('📋 Détails:', error.response?.data);
      const errorMsg = error.response?.data?.error || error.message || 'Erreur inconnue';
      alert(`❌ Erreur: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rag-interface">
      <div className="rag-header">
        <h1>🤖 Assistant RAG Intelligent</h1>
        <p>Uploadez vos PDFs, posez des questions, obtenez des résumés et gagnez des XP !</p>
      </div>

      <div className="rag-content">
        {/* Section Upload et Liste des Documents */}
        <div className="rag-sidebar">
          <div className="upload-section">
            <h2>📄 Mes Documents</h2>
            <label className="upload-btn">
              <Upload size={20} />
              {uploading ? 'Upload en cours...' : 'Upload PDF'}
              <input
                type="file"
                accept=".pdf"
                onChange={handleFileUpload}
                disabled={uploading}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          <div className="documents-list">
            {documents.length === 0 ? (
              <p className="no-docs">Aucun document. Uploadez votre premier PDF !</p>
            ) : (
              documents.map((doc) => (
                <div
                  key={doc.docId || doc.id}
                  className={`document-item ${selectedDocs.includes(doc.docId || doc.id) ? 'selected' : ''}`}
                  onClick={() => toggleDocSelection(doc.docId || doc.id)}
                >
                  <div className="doc-info">
                    <FileText size={18} />
                    <div>
                      <div className="doc-name">{doc.fileName || doc.filename || 'Document sans nom'}</div>
                      <div className="doc-meta">
                        {doc.pages || 0} pages • {doc.uploadDate ? new Date(doc.uploadDate).toLocaleDateString() : 'Date inconnue'}
                      </div>
                    </div>
                  </div>
                  <button
                    className="delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteDoc(doc.docId || doc.id);
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))
            )}
          </div>

          {selectedDocs.length > 0 && (
            <div className="selected-count">
              {selectedDocs.length} document(s) sélectionné(s)
            </div>
          )}
        </div>

        {/* Section Interaction */}
        <div className="rag-main">
          {/* Mode Selection */}
          <div className="mode-selector">
            <button
              className={`mode-btn ${mode === 'question' ? 'active' : ''}`}
              onClick={() => setMode('question')}
            >
              <MessageSquare size={20} />
              Poser une Question
            </button>
            <button
              className={`mode-btn ${mode === 'summary' ? 'active' : ''}`}
              onClick={() => setMode('summary')}
            >
              <BookOpen size={20} />
              Résumer
            </button>
            <button
              className={`mode-btn ${mode === 'clarify' ? 'active' : ''}`}
              onClick={() => setMode('clarify')}
            >
              <HelpCircle size={20} />
              Clarifier un Concept
            </button>
          </div>

          {/* Input Form */}
          <form onSubmit={handleSubmit} className="rag-form">
            <div className="input-group">
              <label>
                {mode === 'question' && '❓ Votre Question'}
                {mode === 'summary' && '📝 Résumé des documents sélectionnés'}
                {mode === 'clarify' && '💡 Concept à Clarifier'}
              </label>
              {mode === 'summary' ? (
                <p className="summary-note">
                  Cliquez sur "Générer" pour obtenir un résumé des documents sélectionnés.
                </p>
              ) : (
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    mode === 'question'
                      ? 'Ex: Quels sont les principaux concepts abordés dans ces documents ?'
                      : 'Ex: Machine Learning'
                  }
                  rows={4}
                  disabled={loading}
                />
              )}
            </div>

            <button
              type="submit"
              className="submit-btn"
              disabled={loading || selectedDocs.length === 0 || (mode !== 'summary' && !input.trim())}
            >
              {loading ? '⏳ Traitement...' : '🚀 Générer'}
            </button>
          </form>

          {/* Response */}
          {response && (
            <div className="rag-response">
              <div className="response-header">
                <h3>
                  {response.type === 'answer' && '💬 Réponse'}
                  {response.type === 'summary' && '📋 Résumé'}
                  {response.type === 'clarification' && '💡 Clarification'}
                </h3>
                <div className="response-badges">
                  {response.isReformulated && (
                    <span className="reformulated-badge">
                      <Sparkles size={14} /> Reformulée par GPT-2
                    </span>
                  )}
                  {response.xpGained && (
                    <span className="xp-badge">+{response.xpGained} XP</span>
                  )}
                </div>
              </div>
              <div className="response-content">
                {response.content}
              </div>
              
              {/* Sources */}
              {response.sources && response.sources.length > 0 && (
                <div className="response-sources">
                  <h4>📚 Sources utilisées :</h4>
                  {response.sources.map((source, index) => (
                    <div key={index} className="source-item">
                      <div className="source-header">
                        <FileText size={14} />
                        <strong>{source.document}</strong>
                        <span className="source-score">Pertinence: {(100 - source.score * 10).toFixed(0)}%</span>
                      </div>
                      <div className="source-excerpt">
                        "{source.excerpt}"
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RAGInterface;
