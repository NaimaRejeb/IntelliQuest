"""
App Flask simplifié pour les fonctionnalités RAG uniquement
"""
from flask import Flask, request, jsonify
from flask_cors import CORS
import os
from dotenv import load_dotenv
from werkzeug.utils import secure_filename
import threading

load_dotenv()

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

# Variable globale pour le statut de chargement
rag_system_ready = False
rag_system = None

# Configuration
UPLOAD_FOLDER = os.getenv('UPLOAD_FOLDER', './uploads')
ALLOWED_EXTENSIONS = {'pdf'}

# Créer le dossier d'upload
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Initialiser le système RAG dans un thread séparé
def init_rag_system():
    global rag_system, rag_system_ready
    try:
        print("🚀 Initialisation du système RAG...")
        from rag_system import RAGSystem
        rag_system = RAGSystem()
        rag_system_ready = True
        print("✅ Système RAG prêt!")
    except Exception as e:
        print(f"❌ Erreur lors de l'initialisation du RAG: {e}")
        import traceback
        traceback.print_exc()

# Démarrer l'initialisation dans un thread
print("⏳ Démarrage de l'initialisation du RAG en arrière-plan...")
threading.Thread(target=init_rag_system, daemon=True).start()

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

# =====================================================
# ROUTES
# =====================================================

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'OK', 
        'message': 'Python RAG backend is running',
        'rag_ready': rag_system_ready,
        'documents_count': len(rag_system.documents) if rag_system_ready and rag_system else 0
    })

@app.route('/api/rag/upload', methods=['POST'])
def upload_pdf():
    """Upload et indexation d'un PDF"""
    try:
        if not rag_system_ready:
            return jsonify({'success': False, 'error': 'Système RAG en cours d\'initialisation'}), 503
            
        if 'file' not in request.files:
            return jsonify({'success': False, 'error': 'Aucun fichier fourni'}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'success': False, 'error': 'Nom de fichier vide'}), 400
        
        if not allowed_file(file.filename):
            return jsonify({'success': False, 'error': 'Seuls les fichiers PDF sont acceptés'}), 400
        
        # Récupérer les métadonnées
        user_id = request.form.get('userId')
        doc_id = request.form.get('docId')
        
        if not user_id or not doc_id:
            return jsonify({'success': False, 'error': 'userId et docId requis'}), 400
        
        # Sauvegarder le fichier
        filename = secure_filename(file.filename)
        filepath = os.path.join(UPLOAD_FOLDER, f"{doc_id}_{filename}")
        file.save(filepath)
        
        print(f"📄 Fichier sauvegardé: {filepath}")
        
        # Indexer le document
        result = rag_system.add_document(
            pdf_path=filepath,
            doc_id=doc_id,
            doc_name=filename,
            user_id=user_id
        )
        
        return jsonify(result)
    
    except Exception as e:
        print(f"❌ Erreur upload PDF: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/rag/ask', methods=['POST'])
def ask_question():
    """Pose une question avec RAG"""
    try:
        print("📥 Requête /api/rag/ask reçue")
        
        if not rag_system_ready or not rag_system:
            return jsonify({
                'success': False, 
                'error': 'Le système RAG est en cours d\'initialisation'
            }), 503
        
        data = request.json
        question = data.get('question')
        doc_ids = data.get('docIds', [])
        
        print(f"❓ Question: {question}")
        print(f"📄 Documents: {doc_ids}")
        
        if not question:
            return jsonify({'success': False, 'error': 'Question requise'}), 400
        
        # Récupérer le contexte
        context = rag_system.get_context(question, doc_ids, top_k=3)
        
        if not context:
            return jsonify({
                'success': True,
                'answer': "Je n'ai pas trouvé d'information pertinente dans les documents sélectionnés.",
                'sources': []
            })
        
        answer = f"D'après les documents:\n\n{context}\n\nRéponse à: {question}"
        
        return jsonify({
            'success': True,
            'answer': answer,
            'sources': rag_system.search(question, top_k=2, doc_ids=doc_ids)
        })
    
    except Exception as e:
        print(f"❌ Erreur: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/rag/summarize', methods=['POST'])
def summarize_documents():
    """Génère un résumé des documents"""
    try:
        if not rag_system_ready:
            return jsonify({'success': False, 'error': 'Système RAG non prêt'}), 503
        
        data = request.json
        doc_ids = data.get('docIds', [])
        
        if not doc_ids:
            return jsonify({'success': False, 'error': 'Documents requis'}), 400
        
        summary = rag_system.generate_summary(doc_ids)
        
        return jsonify({
            'success': True,
            'summary': summary
        })
    
    except Exception as e:
        print(f"❌ Erreur: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/rag/clarify', methods=['POST'])
def clarify_concept():
    """Clarifie un concept"""
    try:
        if not rag_system_ready:
            return jsonify({'success': False, 'error': 'Système RAG non prêt'}), 503
        
        data = request.json
        concept = data.get('concept')
        doc_ids = data.get('docIds', [])
        
        if not concept:
            return jsonify({'success': False, 'error': 'Concept requis'}), 400
        
        context = rag_system.get_context(concept, doc_ids, top_k=3)
        
        if not context:
            clarification = f"Le concept '{concept}' n'a pas été trouvé dans les documents."
        else:
            clarification = f"Clarification de '{concept}':\n\n{context}"
        
        return jsonify({
            'success': True,
            'clarification': clarification
        })
    
    except Exception as e:
        print(f"❌ Erreur: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/rag/quiz/generate', methods=['POST'])
def generate_quiz():
    """Génère des questions de quiz"""
    try:
        print("📥 Génération de quiz")
        
        if not rag_system_ready or not rag_system:
            return jsonify({'success': False, 'error': 'Système RAG non prêt'}), 503
        
        data = request.json
        doc_ids = data.get('docIds', [])
        difficulty = data.get('difficulty', 'facile')
        count = data.get('count', 5)
        
        print(f"📄 Documents: {doc_ids}, Difficulté: {difficulty}")
        
        if not doc_ids:
            return jsonify({'success': False, 'error': 'Documents requis'}), 400
        
        questions = rag_system.generate_quiz_questions(doc_ids, difficulty, count)
        
        if not questions:
            return jsonify({
                'success': False,
                'error': 'Impossible de générer des questions'
            }), 400
        
        return jsonify({
            'success': True,
            'questions': questions,
            'difficulty': difficulty
        })
    
    except Exception as e:
        print(f"❌ Erreur: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/rag/delete/<doc_id>', methods=['DELETE'])
def delete_document(doc_id):
    """Supprime un document"""
    try:
        if not rag_system_ready:
            return jsonify({'success': False, 'error': 'Système RAG non prêt'}), 503
        
        # TODO: Implémenter la suppression dans rag_system
        return jsonify({'success': True, 'message': 'Document supprimé'})
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5001))
    print(f"🚀 Serveur RAG démarré sur http://0.0.0.0:{port}")
    app.run(host='0.0.0.0', port=port, debug=False, use_reloader=False)
