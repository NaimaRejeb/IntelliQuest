from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_socketio import SocketIO, emit
import os
from dotenv import load_dotenv
import threading
import torch
# Import GPT2 only when needed (lazy loading)
# from transformers import (...)
from datasets import load_dataset
import requests
from datetime import datetime
from werkzeug.utils import secure_filename

load_dotenv()

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*", "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"]}}, supports_credentials=True)
socketio = SocketIO(app, cors_allowed_origins='*')

# Handler global pour toutes les requêtes OPTIONS (preflight CORS)
@app.after_request
def after_request(response):
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
    return response

# Variable globale pour le statut de chargement
rag_system_ready = False
rag_system = None
dungeon_master_ready = False
dungeon_master = None

# Configuration
MODEL_DIR = os.getenv('MODEL_DIR', '../custom_gpt2/model')
TOKENIZER_DIR = os.getenv('TOKENIZER_DIR', '../custom_gpt2/tokenizer')
DATA_DIR = os.getenv('DATA_DIR', '../data')
NODE_BACKEND_URL = os.getenv('NODE_BACKEND_URL', 'http://localhost:5000')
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

# Initialiser le Dungeon Master
def init_dungeon_master():
    global dungeon_master, dungeon_master_ready
    try:
        print("🎮 Initialisation du Dungeon Master...")
        from dungeon_master import DungeonMaster
        dungeon_master = DungeonMaster()
        dungeon_master.load_model()
        dungeon_master_ready = True
        print("✅ Dungeon Master prêt!")
    except Exception as e:
        print(f"❌ Erreur lors de l'initialisation du Dungeon Master: {e}")
        import traceback
        traceback.print_exc()

# Démarrer l'initialisation dans des threads
import threading
threading.Thread(target=init_rag_system, daemon=True).start()
threading.Thread(target=init_dungeon_master, daemon=True).start()

# Global variables
current_training = None
model_cache = {}
tokenizer_cache = {}

class TrainingManager:
    def __init__(self):
        self.is_training = False
        self.should_stop = False
        self.training_id = None
        self.trainer = None
    
    def start_training(self, training_id, config):
        self.is_training = True
        self.should_stop = False
        self.training_id = training_id
        
        thread = threading.Thread(
            target=self._train_model,
            args=(training_id, config)
        )
        thread.start()
    
    def stop_training(self):
        self.should_stop = True
        if self.trainer:
            self.trainer.control.should_training_stop = True
    
    def _train_model(self, training_id, config):
        try:
            self._send_log(training_id, "📥 Chargement du dataset...")
            
            # Load dataset
            dataset = load_dataset("wikitext", "wikitext-2-raw-v1", cache_dir=DATA_DIR)
            dataset = dataset.filter(lambda x: len(x["text"]) > 50)
            train_data = dataset["train"]
            
            self._send_log(training_id, f"✅ Dataset chargé: {len(train_data)} exemples")
            
            # Create tokenizer
            self._send_log(training_id, "🔤 Création du tokenizer...")
            tokenizer = GPT2TokenizerFast.from_pretrained("gpt2")
            tokenizer.add_special_tokens({
                "pad_token": "<|pad|>",
                "bos_token": "<|startoftext|>",
                "eos_token": "<|endoftext|>"
            })
            
            # Save tokenizer
            os.makedirs(TOKENIZER_DIR, exist_ok=True)
            tokenizer.save_pretrained(TOKENIZER_DIR)
            tokenizer_cache[training_id] = tokenizer
            
            # Tokenize dataset
            self._send_log(training_id, "⚙️ Tokenization du dataset...")
            
            def tokenize_function(examples):
                return tokenizer(
                    examples["text"],
                    padding="max_length",
                    truncation=True,
                    max_length=config.get('maxLength', 128),
                    return_special_tokens_mask=True
                )
            
            tokenized_data = train_data.map(
                tokenize_function,
                batched=True,
                remove_columns=["text"],
                num_proc=1
            )
            
            # Create model
            self._send_log(training_id, "🧠 Création du modèle GPT-2...")
            model_config = GPT2Config(
                vocab_size=len(tokenizer),
                n_positions=config.get('maxLength', 128),
                n_embd=config.get('nEmbd', 256),
                n_layer=config.get('nLayers', 6),
                n_head=config.get('nHead', 4),
                pad_token_id=tokenizer.pad_token_id,
                bos_token_id=tokenizer.bos_token_id,
                eos_token_id=tokenizer.eos_token_id
            )
            
            model = GPT2LMHeadModel(config=model_config)
            num_params = sum(p.numel() for p in model.parameters())
            self._send_log(training_id, f"✅ Modèle créé avec {num_params:,} paramètres")
            
            # Update metrics
            self._update_metrics(training_id, {
                'totalSteps': len(tokenized_data) // config.get('batchSize', 8) * config.get('numEpochs', 3)
            })
            
            # Data collator
            data_collator = DataCollatorForLanguageModeling(
                tokenizer=tokenizer, mlm=False
            )
            
            # Training arguments
            output_dir = os.path.join(MODEL_DIR, f"training_{training_id}")
            training_args = TrainingArguments(
                output_dir=output_dir,
                num_train_epochs=config.get('numEpochs', 3),
                per_device_train_batch_size=config.get('batchSize', 8),
                learning_rate=config.get('learningRate', 5e-5),
                save_steps=500,
                save_total_limit=3,
                logging_steps=50,
                logging_dir=os.path.join(output_dir, 'logs'),
                report_to='none',
                fp16=torch.cuda.is_available()
            )
            
            # Custom callback for progress updates
            from transformers import TrainerCallback
            
            class ProgressCallback(TrainerCallback):
                def __init__(self, training_manager, training_id):
                    self.training_manager = training_manager
                    self.training_id = training_id
                
                def on_log(self, args, state, control, logs=None, **kwargs):
                    if logs:
                        metrics = {
                            'currentStep': state.global_step,
                            'currentEpoch': state.epoch if state.epoch else 0,
                            'loss': logs.get('loss', 0),
                            'learningRate': logs.get('learning_rate', 0),
                            'progress': (state.global_step / state.max_steps * 100) if state.max_steps else 0
                        }
                        self.training_manager._update_metrics(self.training_id, metrics)
                
                def on_save(self, args, state, control, **kwargs):
                    checkpoint_path = f"{args.output_dir}/checkpoint-{state.global_step}"
                    self.training_manager._send_checkpoint(
                        self.training_id,
                        state.global_step,
                        checkpoint_path
                    )
            
            # Trainer
            self.trainer = Trainer(
                model=model,
                args=training_args,
                train_dataset=tokenized_data,
                data_collator=data_collator,
                callbacks=[ProgressCallback(self, training_id)]
            )
            
            self._send_log(training_id, "🚀 Démarrage de l'entraînement...")
            
            # Train
            self.trainer.train()
            
            if not self.should_stop:
                # Save final model
                final_path = os.path.join(MODEL_DIR, f"final_{training_id}")
                model.save_pretrained(final_path)
                tokenizer.save_pretrained(final_path)
                
                model_cache[training_id] = model
                
                self._send_log(training_id, f"✅ Modèle sauvegardé: {final_path}")
                
                # Mark as complete
                self._mark_complete(training_id, True, final_path)
            else:
                self._mark_complete(training_id, False, None)
                
        except Exception as e:
            error_msg = f"❌ Erreur: {str(e)}"
            self._send_log(training_id, error_msg, level='error')
            self._mark_complete(training_id, False, None)
        finally:
            self.is_training = False
            self.training_id = None
            self.trainer = None
    
    def _send_log(self, training_id, message, level='info'):
        log_data = {
            'log': {
                'message': message,
                'level': level,
                'timestamp': datetime.now().isoformat()
            }
        }
        self._update_training(training_id, log_data)
        socketio.emit('training_log', {'trainingId': training_id, 'log': log_data['log']})
    
    def _update_metrics(self, training_id, metrics):
        self._update_training(training_id, {'metrics': metrics})
    
    def _send_checkpoint(self, training_id, step, path):
        checkpoint_data = {
            'checkpoint': {
                'step': step,
                'path': path,
                'timestamp': datetime.now().isoformat()
            }
        }
        self._update_training(training_id, checkpoint_data)
    
    def _update_training(self, training_id, data):
        try:
            url = f"{NODE_BACKEND_URL}/api/training/{training_id}/metrics"
            requests.put(url, json=data, timeout=5)
        except Exception as e:
            print(f"Failed to update Node backend: {e}")
    
    def _mark_complete(self, training_id, success, model_path):
        try:
            url = f"{NODE_BACKEND_URL}/api/training/{training_id}/complete"
            data = {
                'success': success,
                'modelPath': model_path,
                'log': {
                    'message': '✅ Entraînement terminé avec succès!' if success else '⚠️ Entraînement arrêté',
                    'level': 'info' if success else 'warning'
                }
            }
            requests.put(url, json=data, timeout=5)
        except Exception as e:
            print(f"Failed to mark complete: {e}")

training_manager = TrainingManager()

# Routes
@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'OK', 
        'message': 'Python backend is running',
        'rag_ready': rag_system_ready,
        'documents_count': len(rag_system.documents) if rag_system_ready and rag_system else 0
    })

@app.route('/api/train/start', methods=['POST'])
def start_training():
    data = request.json
    training_id = data.get('trainingId')
    config = data.get('config', {})
    
    if training_manager.is_training:
        return jsonify({
            'success': False,
            'message': 'Un entraînement est déjà en cours'
        }), 400
    
    training_manager.start_training(training_id, config)
    
    return jsonify({
        'success': True,
        'message': 'Entraînement démarré',
        'trainingId': training_id
    })

@app.route('/api/train/stop', methods=['POST'])
def stop_training():
    data = request.json
    training_id = data.get('trainingId')
    
    if not training_manager.is_training:
        return jsonify({
            'success': False,
            'message': 'Aucun entraînement en cours'
        }), 400
    
    training_manager.stop_training()
    
    return jsonify({
        'success': True,
        'message': 'Arrêt de l\'entraînement demandé'
    })

@app.route('/api/model/generate', methods=['POST'])
def generate_text():
    try:
        data = request.json
        prompt = data.get('prompt')
        parameters = data.get('parameters', {})
        training_id = data.get('trainingId')
        
        # Load model and tokenizer
        if training_id and training_id in model_cache:
            model = model_cache[training_id]
            tokenizer = tokenizer_cache[training_id]
        else:
            # Load from checkpoint
            checkpoint_dir = os.path.join(MODEL_DIR, 'checkpoint-1500')
            if not os.path.exists(checkpoint_dir):
                checkpoint_dir = MODEL_DIR
            
            tokenizer = GPT2TokenizerFast.from_pretrained(TOKENIZER_DIR)
            model = GPT2LMHeadModel.from_pretrained(checkpoint_dir)
        
        # Generate
        inputs = tokenizer(prompt, return_tensors='pt')
        
        with torch.no_grad():
            outputs = model.generate(
                inputs['input_ids'],
                max_length=parameters.get('maxLength', 100),
                temperature=parameters.get('temperature', 0.7),
                top_k=parameters.get('topK', 50),
                top_p=parameters.get('topP', 0.95),
                num_return_sequences=parameters.get('numReturn', 1),
                pad_token_id=tokenizer.pad_token_id,
                eos_token_id=tokenizer.eos_token_id,
                do_sample=True,
                repetition_penalty=1.2,
                no_repeat_ngram_size=3
            )
        
        generated_text = tokenizer.decode(outputs[0], skip_special_tokens=True)
        
        return jsonify({
            'success': True,
            'text': generated_text,
            'metadata': {
                'tokensGenerated': len(outputs[0])
            }
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

@app.route('/api/model/info', methods=['GET'])
def model_info():
    try:
        checkpoint_dir = os.path.join(MODEL_DIR, 'checkpoint-1500')
        
        if os.path.exists(checkpoint_dir):
            config = GPT2Config.from_pretrained(checkpoint_dir)
            return jsonify({
                'success': True,
                'modelInfo': {
                    'vocabSize': config.vocab_size,
                    'nLayers': config.n_layer,
                    'nEmbd': config.n_embd,
                    'nHead': config.n_head,
                    'nPositions': config.n_positions
                }
            })
        else:
            return jsonify({
                'success': False,
                'message': 'No model found'
            }), 404
            
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

# =====================================================
# ROUTES RAG (Retrieval-Augmented Generation)
# =====================================================

def allowed_file(filename):
    """Vérifie si le fichier est un PDF"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/api/rag/upload', methods=['POST'])
def upload_pdf():
    """Upload et indexation d'un PDF"""
    try:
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
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/rag/documents', methods=['GET', 'OPTIONS'])
def get_all_documents():
    """Récupère la liste de tous les documents"""
    try:
        if not rag_system_ready or rag_system is None:
            return jsonify({'success': False, 'error': 'Système RAG non initialisé'}), 503
        
        # Pour l'instant, retourne tous les documents
        # TODO: Ajouter l'authentification JWT et filtrer par utilisateur
        documents = []
        for doc_id, metadata in rag_system.doc_metadata.items():
            documents.append({
                'docId': doc_id,  # Frontend attend docId
                'fileName': metadata.get('filename', 'Unknown'),  # Frontend attend fileName
                'uploadDate': metadata.get('upload_date', ''),
                'pages': metadata.get('pages', 0),
                'chunksCount': metadata.get('chunks_count', 0)  # Corrigé: chunks_count au lieu de chunks
            })
        
        return jsonify({
            'success': True,
            'documents': documents
        })
    except Exception as e:
        print(f"❌ Erreur récupération documents: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/rag/documents/<user_id>', methods=['GET', 'OPTIONS'])
def get_user_documents(user_id):
    """Récupère la liste des documents d'un utilisateur"""
    try:
        documents = rag_system.get_user_documents(user_id)
        return jsonify({
            'success': True,
            'documents': documents
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/rag/documents/<doc_id>', methods=['DELETE', 'OPTIONS'])
def delete_document(doc_id):
    """Supprime un document"""
    try:
        if not rag_system_ready or rag_system is None:
            return jsonify({'success': False, 'error': 'Système RAG non initialisé'}), 503
        
        result = rag_system.delete_document(doc_id)
        
        # Supprimer le fichier physique
        for filename in os.listdir(UPLOAD_FOLDER):
            if filename.startswith(doc_id):
                os.remove(os.path.join(UPLOAD_FOLDER, filename))
        
        return jsonify(result)
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/rag/ask-enhanced', methods=['POST'])
@app.route('/api/rag/ask', methods=['POST'])
def ask_question_enhanced():
    """Pose une question avec RAG + Question-Answering extractif"""
    try:
        print("🤖 Requête /api/rag/ask reçue")
        
        if not rag_system_ready or not rag_system:
            print("⚠️ Système RAG non prêt")
            return jsonify({
                'success': False, 
                'error': 'Le système RAG est en cours d\'initialisation. Veuillez patienter quelques secondes.'
            }), 503
        
        data = request.json
        print(f"📝 Data: {data}")
        
        question = data.get('question')
        doc_ids = data.get('docIds', [])
        max_length = data.get('maxLength', 200)
        
        print(f"❓ Question: {question}")
        print(f"📄 Document IDs: {doc_ids}")
        
        if not question:
            return jsonify({'success': False, 'error': 'Question requise'}), 400
        
        # Utiliser Question-Answering extractif
        result = rag_system.generate_answer(
            question, 
            doc_ids, 
            max_length=max_length
        )
        
        print(f"✅ Réponse générée (confiance: {result.get('confidence', 0):.2%})")
        return jsonify({
            'success': True,
            'answer': result['answer'],
            'sources': result['sources'],
            'context_found': result['context_found'],
            'confidence': result.get('confidence', 0)
        })
    
    except Exception as e:
        print(f"❌ Erreur dans ask_question_enhanced: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/rag/summarize', methods=['POST'])
def summarize_documents():
    """Génère un résumé des documents"""
    try:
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
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/rag/clarify', methods=['POST'])
def clarify_concept():
    """Clarifie un concept dans les documents"""
    try:
        data = request.json
        concept = data.get('concept')
        doc_ids = data.get('docIds', [])
        
        if not concept:
            return jsonify({'success': False, 'error': 'Concept requis'}), 400
        
        # Rechercher des informations sur le concept
        context = rag_system.get_context(concept, doc_ids, top_k=3)
        
        if not context:
            return jsonify({
                'success': True,
                'clarification': f"Le concept '{concept}' n'a pas été trouvé dans les documents sélectionnés."
            })
        
        clarification = f"Clarification du concept '{concept}':\n\n{context}"
        
        return jsonify({
            'success': True,
            'clarification': clarification
        })
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/rag/quiz/generate', methods=['POST'])
def generate_quiz():
    """Génère des questions de quiz"""
    try:
        print("📥 Requête /api/rag/quiz/generate reçue")
        
        if not rag_system_ready or not rag_system:
            print("⚠️ Système RAG non prêt")
            return jsonify({
                'success': False, 
                'error': 'Le système RAG est en cours d\'initialisation. Veuillez patienter quelques secondes.'
            }), 503
        
        data = request.json
        print(f"📝 Data: {data}")
        
        doc_ids = data.get('docIds', [])
        difficulty = data.get('difficulty', 'facile')  # facile, intermediaire, difficile
        count = data.get('count', 5)
        
        print(f"📄 Document IDs: {doc_ids}")
        print(f"📊 Difficulté: {difficulty}, Count: {count}")
        
        if not doc_ids:
            return jsonify({'success': False, 'error': 'Documents requis'}), 400
        
        print("🎲 Génération des questions...")
        questions = rag_system.generate_quiz_questions(doc_ids, difficulty, count)
        print(f"✅ {len(questions)} questions générées")
        
        if not questions:
            return jsonify({
                'success': False,
                'error': 'Impossible de générer des questions. Vérifiez que les documents sont correctement indexés.'
            }), 400
        
        return jsonify({
            'success': True,
            'questions': questions,
            'difficulty': difficulty
        })
    
    except Exception as e:
        print(f"❌ Erreur dans generate_quiz: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/rag/quiz/check', methods=['POST'])
def check_quiz_answer():
    """Vérifie une réponse de quiz"""
    try:
        data = request.json
        question_id = data.get('questionId')
        user_answer = data.get('answer')
        correct_answer = data.get('correctAnswer')
        
        is_correct = user_answer == correct_answer
        
        return jsonify({
            'success': True,
            'is_correct': is_correct,
            'feedback': "Correct ! Bonne réponse ✅" if is_correct else "Incorrect. Réessayez ! ❌"
        })
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# ===== QUIZ SESSION ROUTES =====
@app.route('/api/rag/quiz/start', methods=['POST'])
def start_quiz_session():
    """Démarre une session de quiz gamifiée"""
    try:
        print("📥 Requête /api/rag/quiz/start reçue")
        
        if not rag_system_ready or not rag_system:
            return jsonify({
                'success': False, 
                'error': 'Le système RAG est en cours d\'initialisation.'
            }), 503
        
        data = request.json
        doc_ids = data.get('docIds', [])
        difficulty = data.get('difficulty', 'facile')
        count = data.get('count', 5)
        
        print(f"🎯 Démarrage quiz - Docs: {doc_ids}, Difficulté: {difficulty}")
        
        if not doc_ids:
            return jsonify({'success': False, 'error': 'Documents requis'}), 400
        
        # Générer les questions
        questions = rag_system.generate_quiz_questions(doc_ids, difficulty, count)
        
        if not questions:
            return jsonify({
                'success': False,
                'error': 'Impossible de générer des questions.'
            }), 400
        
        # Créer une session ID
        import uuid
        session_id = str(uuid.uuid4())
        
        print(f"✅ Session créée: {session_id}, {len(questions)} questions")
        
        return jsonify({
            'success': True,
            'sessionId': session_id,
            'questions': questions,
            'difficulty': difficulty
        })
    
    except Exception as e:
        print(f"❌ Erreur start_quiz_session: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/rag/quiz/answer', methods=['POST'])
def submit_quiz_answer():
    """Soumet une réponse et retourne le feedback"""
    try:
        data = request.json
        session_id = data.get('sessionId')
        question_id = data.get('questionId')
        answer = data.get('answer')
        correct_answer = data.get('correctAnswer')
        
        is_correct = answer == correct_answer
        
        # Calculer les XP selon la difficulté (extrait du question_id)
        # Format: q_facile_0, q_intermediaire_1, q_difficile_2
        xp_earned = 0
        if is_correct:
            if 'facile' in question_id:
                xp_earned = 10
            elif 'intermediaire' in question_id:
                xp_earned = 25
            elif 'difficile' in question_id:
                xp_earned = 50
            else:
                xp_earned = 10  # Par défaut
        
        return jsonify({
            'success': True,
            'isCorrect': is_correct,
            'feedback': "✅ Bonne réponse !" if is_correct else "❌ Mauvaise réponse",
            'correctAnswer': correct_answer,
            'xpEarned': xp_earned
        })
    
    except Exception as e:
        print(f"❌ Erreur submit_quiz_answer: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/rag/quiz/complete', methods=['POST'])
def complete_quiz_session():
    """Termine la session et calcule les résultats"""
    try:
        data = request.json
        session_id = data.get('sessionId')
        answers = data.get('answers', [])
        total_questions = data.get('totalQuestions', len(answers))  # Utiliser le total envoyé par le frontend
        
        # Calculer les stats
        correct = sum(1 for a in answers if a.get('isCorrect'))
        score = (correct / total_questions * 100) if total_questions > 0 else 0
        
        # XP total
        xp_total = sum(a.get('xpEarned', 0) for a in answers)
        
        print(f"📊 Quiz terminé - Correctes: {correct}/{total_questions}, Score: {score:.0f}%, XP: {xp_total}")
        
        return jsonify({
            'success': True,
            'results': {
                'total': total_questions,
                'correct': correct,
                'score': score,
                'xpEarned': xp_total
            }
        })
    
    except Exception as e:
        print(f"❌ Erreur complete_quiz_session: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)}), 500

# ===== DUNGEON MASTER ROUTES =====
@app.route('/api/dungeon/start', methods=['POST'])
def start_adventure():
    """Démarre une nouvelle aventure"""
    try:
        if not dungeon_master_ready:
            return jsonify({'success': False, 'error': 'Dungeon Master en cours de chargement...'}), 503
        
        data = request.json
        genre = data.get('genre', 'fantasy')
        
        print(f"🎮 Démarrage d'une aventure {genre}")
        
        adventure = dungeon_master.start_adventure(genre)
        suggestions = dungeon_master.get_action_suggestions(adventure['story'])
        
        return jsonify({
            'success': True,
            'story': adventure['story'],
            'genre': adventure['genre'],
            'turn': adventure['turn'],
            'suggestions': suggestions
        })
    
    except Exception as e:
        print(f"❌ Erreur start_adventure: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/dungeon/action', methods=['POST'])
def player_action():
    """Traite l'action du joueur et continue l'histoire"""
    try:
        if not dungeon_master_ready:
            return jsonify({'success': False, 'error': 'Dungeon Master non prêt'}), 503
        
        data = request.json
        context = data.get('context', '')
        action = data.get('action', '')
        
        if not action:
            return jsonify({'success': False, 'error': 'Action requise'}), 400
        
        print(f"🎭 Action du joueur: {action}")
        
        # Générer la suite de l'histoire
        continuation = dungeon_master.continue_story(context, action)
        
        # Nouvelles suggestions
        new_context = f"{context}\n\nTu décides de : {action}\n\n{continuation}"
        suggestions = dungeon_master.get_action_suggestions(new_context)
        
        # XP gagnée (10 XP par action)
        xp_gained = 10
        
        return jsonify({
            'success': True,
            'continuation': continuation,
            'action': action,
            'suggestions': suggestions,
            'xpGained': xp_gained
        })
    
    except Exception as e:
        print(f"❌ Erreur player_action: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)}), 500

if __name__ == '__main__':
    socketio.run(app, host='0.0.0.0', port=int(os.getenv('PORT', 5001)), debug=False, use_reloader=False)
