"""
Système RAG (Retrieval-Augmented Generation) pour l'analyse de documents PDF
Avec Question-Answering extractif pour réponses précises
"""
import os
import PyPDF2
from typing import List, Dict, Optional
import numpy as np
from sentence_transformers import SentenceTransformer
import faiss
import pickle
import json
from datetime import datetime
import torch
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM, pipeline
import re
from collections import Counter
import ollama

class RAGSystem:
    def __init__(self, storage_dir='./rag_storage'):
        """
        Initialise le système RAG avec embeddings et stockage vectoriel
        """
        self.storage_dir = storage_dir
        os.makedirs(storage_dir, exist_ok=True)
        
        # Charger le modèle d'embeddings (multilingual pour supporter français)
        print("📥 Chargement du modèle d'embeddings...")
        try:
            self.embedding_model = SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')
            self.embedding_dim = 384
            print("✅ Modèle d'embeddings chargé avec succès")
        except Exception as e:
            print(f"❌ Erreur lors du chargement du modèle: {e}")
            raise
        
        # Index FAISS pour recherche vectorielle
        self.index = None
        self.documents = []  # Liste des chunks de texte
        self.metadata = []   # Métadonnées des chunks
        self.doc_metadata = {}  # Métadonnées des documents (pour la liste)
        
        # Question-Answering pipeline (lazy loading)
        self.qa_pipeline = None
        self.qa_loaded = False
        
        # FLAN-T5 local pour reformulation (lazy loading)
        self.flan_model = None
        self.flan_tokenizer = None
        self.flan_loaded = False
        
        # Charger l'index existant si disponible
        try:
            self.load_index()
        except Exception as e:
            print(f"⚠️ Impossible de charger l'index existant: {e}")
            print("   Un nouvel index sera créé lors du premier upload")
    
    def extract_text_from_pdf(self, pdf_path: str) -> str:
        """
        Extrait le texte d'un fichier PDF
        """
        text = ""
        try:
            with open(pdf_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                for page_num, page in enumerate(pdf_reader.pages):
                    page_text = page.extract_text()
                    text += f"\n--- Page {page_num + 1} ---\n{page_text}"
        except Exception as e:
            print(f"❌ Erreur lors de l'extraction du PDF: {e}")
            return ""
        return text
    
    def chunk_text(self, text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
        """
        Découpe le texte en chunks avec overlap
        """
        words = text.split()
        chunks = []
        
        for i in range(0, len(words), chunk_size - overlap):
            chunk = ' '.join(words[i:i + chunk_size])
            if chunk.strip():
                chunks.append(chunk)
        
        return chunks
    
    def add_document(self, pdf_path: str, doc_id: str, doc_name: str, user_id: str) -> Dict:
        """
        Ajoute un document PDF au système RAG
        """
        print(f"📄 Traitement du document: {doc_name}")
        
        # Extraire le texte
        text = self.extract_text_from_pdf(pdf_path)
        if not text:
            return {'success': False, 'error': 'Impossible d\'extraire le texte du PDF'}
        
        # Compter les pages
        try:
            with open(pdf_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                page_count = len(pdf_reader.pages)
        except:
            page_count = 0
        
        # Découper en chunks
        chunks = self.chunk_text(text)
        print(f"✂️ Document découpé en {len(chunks)} chunks")
        
        # Générer les embeddings
        print("🔢 Génération des embeddings...")
        embeddings = self.embedding_model.encode(chunks, show_progress_bar=True)
        
        # Créer ou mettre à jour l'index FAISS
        if self.index is None:
            self.index = faiss.IndexFlatL2(self.embedding_dim)
        
        # Ajouter les embeddings à l'index
        self.index.add(np.array(embeddings).astype('float32'))
        
        # Sauvegarder les chunks et métadonnées
        start_idx = len(self.documents)
        for i, chunk in enumerate(chunks):
            self.documents.append(chunk)
            self.metadata.append({
                'doc_id': doc_id,
                'doc_name': doc_name,
                'user_id': user_id,
                'chunk_id': i,
                'timestamp': datetime.now().isoformat()
            })
        
        # Sauvegarder les métadonnées du document
        self.doc_metadata[doc_id] = {
            'doc_id': doc_id,
            'filename': doc_name,
            'user_id': user_id,
            'upload_date': datetime.now().isoformat(),
            'pages': page_count,
            'chunks_count': len(chunks)
        }
        
        # Sauvegarder l'index
        self.save_index()
        
        return {
            'success': True,
            'doc_id': doc_id,
            'chunks_count': len(chunks),
            'total_chunks': len(self.documents)
        }
    
    def search(self, query: str, top_k: int = 5, doc_ids: Optional[List[str]] = None) -> List[Dict]:
        """
        Recherche hybride : FAISS (sémantique) + BM25 (mots-clés) + Position Boost
        """
        print(f"🔍 Recherche pour: '{query}'")
        print(f"📄 Doc IDs demandés: {doc_ids}")
        print(f"📊 Total chunks disponibles: {len(self.documents)}")
        
        if self.index is None or len(self.documents) == 0:
            print("⚠️ Index vide ou non initialisé")
            return []
        
        # Détecter si la question concerne les métadonnées (titre, nom, auteur, etc.)
        metadata_keywords = ['nom', 'titre', 'appelle', "s'appelle", 'auteur', 'sujet', 'thème', 'projet']
        is_metadata_query = any(keyword in query.lower() for keyword in metadata_keywords)
        
        if is_metadata_query:
            print("📌 Requête métadonnées détectée → boost des premiers chunks")
        
        # 1. Recherche sémantique FAISS
        query_embedding = self.embedding_model.encode([query])
        distances, indices = self.index.search(
            np.array(query_embedding).astype('float32'), 
            min(top_k * 3, len(self.documents))
        )
        
        # 2. Recherche par mots-clés (BM25 simplifié)
        keyword_scores = self._bm25_search(query, top_k * 3)
        
        print(f"🎯 FAISS a trouvé {len(indices[0])} résultats")
        
        # 3. Fusionner les scores (RRF - Reciprocal Rank Fusion)
        combined_scores = {}
        
        # Scores FAISS (convertir distance en score : plus petit = meilleur)
        for rank, (distance, idx) in enumerate(zip(distances[0], indices[0])):
            if idx < len(self.documents):
                combined_scores[idx] = combined_scores.get(idx, 0) + 1.0 / (rank + 1)
        
        # Scores BM25
        for rank, (idx, score) in enumerate(keyword_scores):
            combined_scores[idx] = combined_scores.get(idx, 0) + 1.0 / (rank + 1)
        
        # Boost pour les premiers chunks si requête métadonnées
        if is_metadata_query:
            for idx in range(min(5, len(self.documents))):  # Les 5 premiers chunks
                boost = 2.0 / (idx + 1)  # Chunk 0: +2.0, Chunk 1: +1.0, Chunk 2: +0.67, etc.
                combined_scores[idx] = combined_scores.get(idx, 0) + boost
                print(f"   🎯 Boost Chunk {idx}: +{boost:.2f}")
        
        # 4. Trier par score combiné
        sorted_indices = sorted(combined_scores.items(), key=lambda x: x[1], reverse=True)
        
        # 5. Construire les résultats
        results = []
        for idx, combined_score in sorted_indices:
            if idx < len(self.documents):
                metadata = self.metadata[idx]
                
                # Calculer le score FAISS original
                faiss_rank = list(indices[0]).index(idx) if idx in indices[0] else 999
                faiss_distance = distances[0][faiss_rank] if faiss_rank < len(distances[0]) else 999
                
                print(f"   - Chunk {idx}: doc_id={metadata.get('doc_id')}, faiss_score={faiss_distance:.4f}, combined_score={combined_score:.4f}")
                
                # Filtrer par doc_ids si spécifié
                if doc_ids and metadata['doc_id'] not in doc_ids:
                    print(f"     ❌ Filtré (doc_id non dans la liste)")
                    continue
                
                print(f"     ✅ Accepté")
                results.append({
                    'text': self.documents[idx],
                    'score': float(faiss_distance),  # Garder le score FAISS pour compatibilité
                    'metadata': metadata
                })
                
                if len(results) >= top_k:
                    break
        
        print(f"✅ Retour de {len(results)} résultats filtrés")
        return results
    
    def _bm25_search(self, query: str, top_k: int = 10) -> List[tuple]:
        """
        Recherche simple basée sur les mots-clés (BM25 simplifié)
        Retourne: List[(chunk_idx, score)]
        """
        # Tokenizer simple
        query_terms = set(re.findall(r'\w+', query.lower()))
        
        scores = []
        for idx, doc in enumerate(self.documents):
            doc_terms = re.findall(r'\w+', doc.lower())
            doc_term_freq = Counter(doc_terms)
            
            # Score simple : nombre de mots de la requête présents dans le document
            score = sum(doc_term_freq.get(term, 0) for term in query_terms)
            
            if score > 0:
                scores.append((idx, score))
        
        # Trier par score décroissant
        scores.sort(key=lambda x: x[1], reverse=True)
        return scores[:top_k]
    
    def get_context(self, query: str, doc_ids: Optional[List[str]] = None, top_k: int = 3) -> str:
        """
        Récupère le contexte pertinent pour une requête avec reformulation Ollama
        """
        results = self.search(query, top_k, doc_ids)
        
        if not results:
            return ""
        
        # Essayer la reformulation avec Ollama
        try:
            clarification = self._clarify_with_ollama(query, results)
            if clarification:
                return clarification
        except Exception as e:
            print(f"⚠️ Ollama non disponible pour clarification : {e}")
        
        # Fallback : contexte brut
        context_parts = []
        for i, result in enumerate(results, 1):
            doc_name = result['metadata']['doc_name']
            text = result['text'][:500]  # Limiter la taille
            context_parts.append(f"[Document: {doc_name}]\n{text}")
        
        return "\n\n".join(context_parts)
    
    def generate_summary(self, doc_ids: List[str]) -> str:
        """
        Génère un résumé des documents sélectionnés avec reformulation Ollama
        """
        # Récupérer tous les chunks des documents
        relevant_chunks = []
        for doc_id in doc_ids:
            chunks = [
                self.documents[i] 
                for i, meta in enumerate(self.metadata) 
                if meta['doc_id'] == doc_id
            ]
            relevant_chunks.extend(chunks[:5])  # Prendre les 5 premiers chunks
        
        if not relevant_chunks:
            return "Aucun contenu trouvé."
        
        # Essayer la reformulation avec Ollama
        try:
            summary = self._summarize_with_ollama(relevant_chunks, doc_ids)
            if summary:
                return summary
        except Exception as e:
            print(f"⚠️ Ollama non disponible pour résumé : {e}")
            import traceback
            traceback.print_exc()  # Afficher la trace complète
        
        # Fallback : échantillon brut
        sample_text = " ".join(relevant_chunks[:3])
        return f"Résumé basé sur les documents sélectionnés:\n\n{sample_text[:1000]}..."
    
    def generate_quiz_questions(self, doc_ids: List[str], difficulty: str, count: int = 5) -> List[Dict]:
        """
        Génère des questions de quiz basées sur les documents
        """
        print(f"🎲 Génération de {count} questions de difficulté '{difficulty}'")
        print(f"📄 Documents demandés: {doc_ids}")
        print(f"📊 Total documents indexés: {len(self.documents)}")
        print(f"📋 Total métadonnées: {len(self.metadata)}")
        
        # Vérifier que nous avons des documents
        if not self.documents or not self.metadata:
            print("⚠️ Aucun document indexé dans le système!")
            return []
        
        # Récupérer le contenu des documents
        relevant_chunks = []
        for doc_id in doc_ids:
            chunks = [
                self.documents[i] 
                for i, meta in enumerate(self.metadata) 
                if meta.get('doc_id') == doc_id
            ]
            print(f"   - Document {doc_id}: {len(chunks)} chunks trouvés")
            
            # Afficher un aperçu du premier chunk
            if chunks:
                print(f"     Aperçu: {chunks[0][:100]}...")
            
            relevant_chunks.extend(chunks[:10])
        
        if not relevant_chunks:
            print("⚠️ Aucun chunk trouvé pour les documents demandés!")
            return []
        
        print(f"✅ {len(relevant_chunks)} chunks trouvés au total")
        
        # Générer des questions avec Ollama
        questions = []
        xp_rewards = {'facile': 10, 'intermediaire': 25, 'difficile': 50}
        xp = xp_rewards.get(difficulty, 10)
        
        print(f"🤖 Tentative de génération avec Ollama...")
        try:
            questions = self._generate_quiz_with_ollama(relevant_chunks, difficulty, count, xp)
            if questions and len(questions) > 0:
                print(f"✅ {len(questions)} questions générées avec Ollama")
                return questions
            else:
                print("⚠️ Ollama n'a retourné aucune question, utilisation du fallback")
        except Exception as e:
            print(f"⚠️ Ollama non disponible pour quiz : {e}")
            import traceback
            print("📋 Traceback complet:")
            traceback.print_exc()
        
        # Fallback : questions basiques
        print("⚠️ Génération de questions fallback (basées sur le contenu réel)")
        for i in range(min(count, len(relevant_chunks))):
            chunk = relevant_chunks[i]
            
            # Extraire des phrases clés du chunk
            sentences = [s.strip() for s in chunk.split('.') if len(s.strip()) > 20]
            
            if not sentences:
                continue
            
            # Prendre la première phrase significative
            main_sentence = sentences[0][:200]
            
            # Créer une question basée sur cette phrase
            questions.append({
                'id': f'q_{difficulty}_{i}',
                'type': 'multiple_choice',
                'difficulty': difficulty,
                'question': f"D'après le document, quelle affirmation concernant ce sujet est vraie ?",
                'options': [
                    main_sentence,  # La vraie phrase du document
                    "Cette information n'est pas mentionnée dans le document",
                    "Le document affirme le contraire de cette information",
                    "Cette information est partiellement incorrecte"
                ],
                'correctAnswer': 0,
                'context': chunk[:300],
                'xpReward': xp
            })
        
        return questions
    
    def save_index(self):
        """
        Sauvegarde l'index FAISS et les métadonnées
        """
        if self.index is not None:
            index_path = os.path.join(self.storage_dir, 'faiss_index.bin')
            faiss.write_index(self.index, index_path)
        
        docs_path = os.path.join(self.storage_dir, 'documents.pkl')
        with open(docs_path, 'wb') as f:
            pickle.dump({
                'documents': self.documents, 
                'metadata': self.metadata,
                'doc_metadata': self.doc_metadata
            }, f)
        
        print("💾 Index et métadonnées sauvegardés")
    
    def load_index(self):
        """
        Charge l'index FAISS et les métadonnées
        """
        index_path = os.path.join(self.storage_dir, 'faiss_index.bin')
        docs_path = os.path.join(self.storage_dir, 'documents.pkl')
        
        try:
            if os.path.exists(index_path):
                self.index = faiss.read_index(index_path)
                print("✅ Index FAISS chargé")
            
            if os.path.exists(docs_path):
                with open(docs_path, 'rb') as f:
                    data = pickle.load(f)
                    self.documents = data.get('documents', [])
                    self.metadata = data.get('metadata', [])
                    self.doc_metadata = data.get('doc_metadata', {})
                print(f"✅ {len(self.documents)} chunks chargés, {len(self.doc_metadata)} documents")
        except Exception as e:
            print(f"⚠️ Erreur lors du chargement: {e}")
    
    def delete_document(self, doc_id: str):
        """
        Supprime un document du système (reconstruction de l'index)
        """
        # Filtrer les documents
        indices_to_keep = [
            i for i, meta in enumerate(self.metadata) 
            if meta['doc_id'] != doc_id
        ]
        
        if len(indices_to_keep) == len(self.documents):
            return {'success': False, 'error': 'Document non trouvé'}
        
        # Reconstruire les listes
        self.documents = [self.documents[i] for i in indices_to_keep]
        self.metadata = [self.metadata[i] for i in indices_to_keep]
        
        # Supprimer de doc_metadata
        if doc_id in self.doc_metadata:
            del self.doc_metadata[doc_id]
        
        # Reconstruire l'index FAISS
        if self.documents:
            embeddings = self.embedding_model.encode(self.documents, show_progress_bar=True)
            self.index = faiss.IndexFlatL2(self.embedding_dim)
            self.index.add(np.array(embeddings).astype('float32'))
        else:
            self.index = None
        
        self.save_index()
        
        return {'success': True, 'remaining_chunks': len(self.documents)}
    
    def get_user_documents(self, user_id: str) -> List[Dict]:
        """
        Récupère la liste des documents d'un utilisateur
        """
        user_docs = {}
        for meta in self.metadata:
            if meta['user_id'] == user_id:
                doc_id = meta['doc_id']
                if doc_id not in user_docs:
                    user_docs[doc_id] = {
                        'doc_id': doc_id,
                        'doc_name': meta['doc_name'],
                        'chunks_count': 0,
                        'timestamp': meta['timestamp']
                    }
                user_docs[doc_id]['chunks_count'] += 1
        
        return list(user_docs.values())
    
    def _load_flan_t5(self):
        """
        Charge le modèle FLAN-T5 en local (lazy loading)
        """
        if not self.flan_loaded:
            try:
                print("🤖 Chargement de FLAN-T5 local...")
                model_name = "google/flan-t5-base"  # Version base pour meilleure qualité
                
                self.flan_tokenizer = AutoTokenizer.from_pretrained(model_name)
                self.flan_model = AutoModelForSeq2SeqLM.from_pretrained(model_name)
                
                # Mode évaluation
                self.flan_model.eval()
                
                # GPU si disponible
                if torch.cuda.is_available():
                    self.flan_model = self.flan_model.cuda()
                    print("✅ FLAN-T5 chargé sur GPU")
                else:
                    print("✅ FLAN-T5 chargé sur CPU")
                
                self.flan_loaded = True
            except Exception as e:
                print(f"❌ Erreur lors du chargement de FLAN-T5: {e}")
                raise
    
    def _reformulate_with_flan(self, query: str, context: str, max_length: int = 200) -> str:
        """
        Reformule la réponse avec FLAN-T5 local
        """
        try:
            self._load_flan_t5()
            
            # Prompt plus clair et direct
            prompt = f"""Réponds à cette question en français en te basant sur le contexte fourni.

Contexte: {context[:400]}

Question: {query}

Réponse en français (réponds directement à la question):"""
            
            # Tokenizer
            inputs = self.flan_tokenizer(
                prompt,
                return_tensors='pt',
                truncation=True,
                max_length=512
            )
            
            if torch.cuda.is_available():
                inputs = {k: v.cuda() for k, v in inputs.items()}
            
            # Générer
            print("🤖 Génération de la réponse avec FLAN-T5...")
            with torch.no_grad():
                outputs = self.flan_model.generate(
                    **inputs,
                    max_new_tokens=150,
                    num_beams=4,
                    temperature=0.8,
                    do_sample=False,
                    early_stopping=True,
                    no_repeat_ngram_size=3
                )
            
            # Décoder
            answer = self.flan_tokenizer.decode(outputs[0], skip_special_tokens=True)
            print(f"✅ Réponse générée: {answer[:100]}...")
            
            # Si la réponse est vide ou juste du contexte copié, retourner vide
            if not answer or answer.strip().startswith("---"):
                print("⚠️ Réponse invalide, utilisation du contexte brut")
                return ""
            
            return answer.strip()
            
        except Exception as e:
            print(f"❌ Erreur FLAN-T5: {e}")
            import traceback
            traceback.print_exc()
            return ""
    
    def generate_answer(self, query: str, doc_ids: Optional[List[str]] = None, 
                       max_length: int = 200) -> Dict:
        """
        Génère une réponse simple en retournant les passages pertinents
        """
        # 1. Recherche des passages pertinents
        results = self.search(query, top_k=3, doc_ids=doc_ids)
        
        if not results:
            return {
                'answer': "Désolé, je n'ai pas trouvé d'information pertinente dans les documents.",
                'sources': [],
                'context_found': False
            }
        
        # Préparer les sources
        sources = []
        for result in results:
            sources.append({
                'document': result['metadata']['doc_name'],
                'doc_id': result['metadata']['doc_id'],
                'chunk_id': result['metadata']['chunk_id'],
                'score': result['score'],
                'excerpt': result['text'][:200] + "..."
            })
        
        # 2. Reformuler avec Ollama
        try:
            reformulated_answer = self._reformulate_with_ollama(query, results)
            if reformulated_answer:
                return {
                    'answer': reformulated_answer,
                    'sources': sources,
                    'context_found': True,
                    'confidence': 0.9,
                    'reformulated': True
                }
        except Exception as ollama_error:
            print(f"⚠️ Ollama non disponible : {ollama_error}")
            print("💡 Installez Ollama pour activer la reformulation : https://ollama.ai")
        
        # 3. Fallback : retourner les passages bruts
        passages = []
        
        for i, result in enumerate(results, 1):
            passages.append(f"[Passage {i}] {result['text'][:300]}...")
        
        answer = "\n\n".join(passages)
        
        return {
            'answer': answer,
            'sources': sources,
            'context_found': True,
            'confidence': 0.8
        }
    
    def _return_passages(self, results):
        """Retourne les passages bruts (mode fallback)"""
        # Diversifier les résultats
        diverse_results = self._diversify_results(results, max_results=3, similarity_threshold=0.70)
        
        context_parts = []
        sources = []
        
        for i, result in enumerate(diverse_results, 1):
            # Limiter chaque passage à 400 caractères
            passage_text = result['text']
            if len(passage_text) > 400:
                passage_text = passage_text[:400] + "..."
            
            context_parts.append(f"[Passage {i}]\n{passage_text}")
            sources.append({
                'document': result['metadata']['doc_name'],
                'doc_id': result['metadata']['doc_id'],
                'chunk_id': result['metadata']['chunk_id'],
                'score': result['score'],
                'excerpt': result['text'][:200] + "..." if len(result['text']) > 200 else result['text']
            })
        
        context = "\n\n".join(context_parts)
        answer = f"Voici les passages pertinents du document :\n\n{context}"
        
        print(f"✅ {len(diverse_results)} passages sélectionnés, réponse totale: {len(answer)} caractères")
        
        return {
            'answer': answer,
            'sources': sources,
            'context_found': True,
            'confidence': 0.75
        }
    
    def _reformulate_with_ollama(self, question: str, results: List[Dict], model: str = "mistral") -> Optional[str]:
        """
        Reformule les résultats du RAG avec Ollama pour une réponse naturelle
        
        Args:
            question: La question de l'utilisateur
            results: Les résultats de la recherche vectorielle
            model: Le modèle Ollama à utiliser (mistral, llama3.2, phi3, etc.)
        
        Returns:
            Réponse reformulée ou None si erreur
        """
        if not results:
            return None
        
        # Préparer le contexte à partir des meilleurs résultats
        context_parts = []
        for i, result in enumerate(results[:3], 1):  # Top 3 résultats
            context_parts.append(f"Document {i}: {result['text'][:500]}")
        
        context = "\n\n".join(context_parts)
        
        # Créer le prompt pour Ollama
        prompt = f"""Tu es un assistant qui répond aux questions en te basant uniquement sur les documents fournis.

Question : {question}

Documents de référence :
{context}

Instructions :
1. Réponds à la question en français de manière claire et naturelle
2. Base ta réponse UNIQUEMENT sur les informations des documents ci-dessus
3. Si les documents ne contiennent pas l'information, dis-le clairement
4. Cite les informations pertinentes sans inventer
5. Sois concis mais complet (2-4 phrases maximum)

Réponse :"""
        
        try:
            # Appeler Ollama
            response = ollama.chat(
                model=model,
                messages=[{
                    'role': 'user',
                    'content': prompt
                }],
                options={
                    'temperature': 0.3,  # Peu créatif, plus factuel
                    'top_p': 0.9,
                    'max_tokens': 300
                }
            )
            
            answer = response['message']['content'].strip()
            print(f"✅ Réponse reformulée avec Ollama ({model}): {len(answer)} caractères")
            return answer
            
        except Exception as e:
            print(f"❌ Erreur Ollama : {e}")
            return None
    
    def _clarify_with_ollama(self, concept: str, results: List[Dict], model: str = "mistral") -> Optional[str]:
        """
        Clarifie un concept avec Ollama
        
        Args:
            concept: Le concept à clarifier
            results: Les résultats de la recherche vectorielle
            model: Le modèle Ollama à utiliser
        
        Returns:
            Clarification du concept ou None si erreur
        """
        if not results:
            return None
        
        # Préparer le contexte
        context_parts = []
        for i, result in enumerate(results[:3], 1):
            doc_name = result['metadata']['doc_name']
            context_parts.append(f"[Document {i}: {doc_name}]\n{result['text'][:600]}")
        
        context = "\n\n".join(context_parts)
        
        # Créer le prompt
        prompt = f"""Tu es un assistant pédagogique qui explique des concepts de manière claire.

Concept à clarifier : {concept}

Documents de référence :
{context}

Instructions :
1. Explique le concept '{concept}' en français de manière claire et pédagogique
2. Base ton explication UNIQUEMENT sur les informations des documents
3. Structure ta réponse avec :
   - Une définition simple (1-2 phrases)
   - Les points clés à retenir (liste à puces si pertinent)
   - Un exemple concret si mentionné dans les documents
4. Sois concis mais complet (3-5 phrases maximum)
5. Si le concept n'est pas dans les documents, dis-le clairement

Clarification :"""
        
        try:
            response = ollama.chat(
                model=model,
                messages=[{
                    'role': 'user',
                    'content': prompt
                }],
                options={
                    'temperature': 0.4,
                    'top_p': 0.9,
                    'max_tokens': 400
                }
            )
            
            clarification = response['message']['content'].strip()
            print(f"✅ Concept clarifié avec Ollama ({model}): {len(clarification)} caractères")
            return clarification
            
        except Exception as e:
            print(f"❌ Erreur Ollama clarification : {e}")
            return None
    
    def _summarize_with_ollama(self, chunks: List[str], doc_ids: List[str], model: str = "mistral") -> Optional[str]:
        """
        Génère un résumé des documents avec Ollama
        
        Args:
            chunks: Les chunks de texte des documents
            doc_ids: Les IDs des documents
            model: Le modèle Ollama à utiliser
        
        Returns:
            Résumé des documents ou None si erreur
        """
        if not chunks:
            return None
        
        # Préparer le contenu (limiter pour ne pas dépasser les tokens)
        content_parts = []
        total_chars = 0
        max_chars = 3000  # Limite pour le contexte
        
        for i, chunk in enumerate(chunks[:10], 1):  # Max 10 chunks
            if total_chars + len(chunk) > max_chars:
                break
            content_parts.append(f"[Partie {i}] {chunk[:400]}")
            total_chars += len(chunk)
        
        content = "\n\n".join(content_parts)
        
        # Récupérer les noms des documents
        doc_names = []
        for doc_id in doc_ids:
            if doc_id in self.doc_metadata:
                # Support des anciennes et nouvelles versions
                doc_name = self.doc_metadata[doc_id].get('filename') or self.doc_metadata[doc_id].get('name', 'document')
                doc_names.append(doc_name)
        
        docs_list = ", ".join(doc_names) if doc_names else "documents sélectionnés"
        
        # Créer le prompt
        prompt = f"""Tu es un assistant qui crée des résumés clairs et structurés.

Documents à résumer : {docs_list}

Contenu des documents :
{content}

Instructions :
1. Crée un résumé synthétique en français
2. Structure le résumé avec :
   - Le contexte principal (1-2 phrases)
   - Les points clés abordés (liste à puces, 3-5 points)
   - Les informations importantes à retenir
3. Reste fidèle au contenu des documents
4. Sois concis mais informatif (maximum 6-8 phrases)
5. Utilise un langage clair et professionnel

Résumé :"""
        
        try:
            response = ollama.chat(
                model=model,
                messages=[{
                    'role': 'user',
                    'content': prompt
                }],
                options={
                    'temperature': 0.4,
                    'top_p': 0.9,
                    'max_tokens': 500
                }
            )
            
            summary = response['message']['content'].strip()
            print(f"✅ Résumé généré avec Ollama ({model}): {len(summary)} caractères")
            return summary
            
        except Exception as e:
            print(f"❌ Erreur Ollama résumé : {e}")
            return None
        
        return {
            'answer': answer,
            'sources': sources,
            'is_reformulated': False,
            'context_found': True
        }
    
    def _generate_quiz_with_ollama(self, chunks: List[str], difficulty: str, count: int, xp: int, model: str = "mistral") -> List[Dict]:
        """
        Génère des questions de quiz avec Ollama basées sur le contenu des documents
        """
        if not chunks:
            return None
        
        # Préparer le contenu - AUGMENTER LA TAILLE
        content_sample = []
        total_chars = 0
        max_chars = 4000  # Augmenté pour plus de contenu
        
        for chunk in chunks[:10]:  # Plus de chunks
            if total_chars + len(chunk) > max_chars:
                break
            content_sample.append(chunk)
            total_chars += len(chunk)
        
        content = "\n\n".join(content_sample)
        
        print(f"📄 Contenu envoyé à Ollama ({len(content)} caractères):")
        print(f"   Aperçu: {content[:300]}...")
        
        # Instructions selon difficulté - SIMPLIFIÉES
        diff_instructions = {
            'facile': "des faits simples et directs du texte",
            'intermediaire': "la compréhension et les liens entre concepts du texte", 
            'difficile': "l'analyse approfondie et la synthèse du texte"
        }
        
        instruction = diff_instructions.get(difficulty, diff_instructions['facile'])
        
        # NOUVEAU PROMPT - Ultra simple et direct
        system_prompt = f"""Tu es un générateur de questions de quiz strictement basées sur un texte fourni.
Tu dois TOUJOURS créer des questions sur le CONTENU du texte, jamais sur autre chose.
Les questions doivent tester {instruction}."""

        user_prompt = f"""Voici le texte source :

---DÉBUT DU TEXTE---
{content}
---FIN DU TEXTE---

Crée {count} questions QCM (4 options A/B/C/D) sur CE TEXTE uniquement.

Utilise ce format exact :

QUESTION 1:
Question: [ta question sur le texte ci-dessus]
A) [option du texte]
B) [option du texte]
C) [option du texte]
D) [option du texte]
REPONSE: [A/B/C/D]

Continue avec QUESTION 2, 3, etc. jusqu'à {count}.

RAPPEL IMPORTANT : Tes questions doivent porter sur le CONTENU du texte entre les balises ---DÉBUT DU TEXTE--- et ---FIN DU TEXTE---, pas sur ce prompt ni sur la méthodologie."""
        
        try:
            response = ollama.chat(
                model=model,
                messages=[
                    {'role': 'system', 'content': system_prompt},
                    {'role': 'user', 'content': user_prompt}
                ],
                options={
                    'temperature': 0.7,
                    'num_predict': 2000  # Limiter la longueur de réponse
                }
            )
            
            quiz_text = response['message']['content'].strip()
            print(f"📝 Réponse brute d'Ollama ({len(quiz_text)} caractères):")
            print("=" * 80)
            print(quiz_text[:500])  # Afficher les 500 premiers caractères
            print("..." if len(quiz_text) > 500 else "")
            print("=" * 80)
            
            questions = self._parse_ollama_quiz(quiz_text, difficulty, xp)
            
            if not questions or len(questions) == 0:
                print("⚠️ Parsing a échoué, tentative avec fallback...")
                return None
            
            print(f"✅ {len(questions)} questions générées avec Ollama")
            return questions
            
        except Exception as e:
            print(f"❌ Erreur Ollama quiz: {e}")
            import traceback
            traceback.print_exc()
            return None
    
    def _parse_ollama_quiz(self, quiz_text: str, difficulty: str, xp: int) -> List[Dict]:
        """Parse le texte généré par Ollama"""
        questions = []
        
        # Ollama peut utiliser "QUESTION 1:" ou "1." - on essaie les deux
        # D'abord essayer avec des numéros (1., 2., etc.)
        import re
        
        # Pattern pour détecter les questions numérotées (1. Question:, 2. Question:, etc.)
        question_pattern = r'(\d+)\.\s*Question:'
        question_matches = list(re.finditer(question_pattern, quiz_text, re.IGNORECASE))
        
        if len(question_matches) == 0:
            # Essayer avec "QUESTION X:"
            parts = quiz_text.split('QUESTION')
            if len(parts) > 1:
                return self._parse_ollama_quiz_old_format(quiz_text, difficulty, xp)
            else:
                print("⚠️ Aucun format de question reconnu")
                return []
        
        print(f"📊 {len(question_matches)} questions détectées par pattern")
        
        # Parser chaque question
        for i, match in enumerate(question_matches):
            try:
                # Extraire le texte de cette question
                start_pos = match.start()
                end_pos = question_matches[i + 1].start() if i + 1 < len(question_matches) else len(quiz_text)
                question_block = quiz_text[start_pos:end_pos]
                
                lines = [l.strip() for l in question_block.split('\n') if l.strip()]
                
                question_text = None
                options = []
                correct_answer = 0
                
                for line in lines:
                    # La question est sur la ligne qui contient "Question:"
                    if 'Question:' in line:
                        question_text = line.split('Question:')[-1].strip()
                    # Les options A, B, C, D
                    elif re.match(r'\s*A\)', line):
                        options.append(line.split('A)')[-1].strip())
                    elif re.match(r'\s*B\)', line):
                        options.append(line.split('B)')[-1].strip())
                    elif re.match(r'\s*C\)', line):
                        options.append(line.split('C)')[-1].strip())
                    elif re.match(r'\s*D\)', line):
                        options.append(line.split('D)')[-1].strip())
                    # La réponse
                    elif 'REPONSE:' in line.upper() or 'RÉPONSE:' in line.upper():
                        answer_part = re.split(r'R[ÉE]PONSE:', line, flags=re.IGNORECASE)[-1].strip()
                        if answer_part:
                            answer_letter = answer_part[0].upper()
                            if answer_letter in ['A', 'B', 'C', 'D']:
                                correct_answer = ord(answer_letter) - ord('A')
                                print(f"   📝 Q{i+1} - Réponse: {answer_letter} (index {correct_answer})")
                
                if question_text and len(options) >= 3:  # Au moins 3 options
                    # Si moins de 4 options, ajouter une option par défaut
                    while len(options) < 4:
                        options.append("Option manquante")
                    
                    questions.append({
                        'id': f'q_{difficulty}_{i}',
                        'type': 'multiple_choice',
                        'difficulty': difficulty,
                        'question': question_text,
                        'options': options[:4],  # Prendre max 4 options
                        'correctAnswer': correct_answer,
                        'context': '',
                        'xpReward': xp
                    })
                    print(f"   ✅ Question {i+1} parsée: {question_text[:50]}...")
                else:
                    print(f"   ⚠️ Question {i+1} incomplète (Q:{question_text is not None}, Opts:{len(options)})")
                    
            except Exception as e:
                print(f"   ❌ Erreur parsing question {i+1}: {e}")
                continue
        
        return questions
    
    def _parse_ollama_quiz_old_format(self, quiz_text: str, difficulty: str, xp: int) -> List[Dict]:
        """Parse l'ancien format avec 'QUESTION X:'"""
        questions = []
        parts = quiz_text.split('QUESTION')
        
        for i, part in enumerate(parts[1:], 1):
            try:
                lines = [l.strip() for l in part.split('\n') if l.strip()]
                
                question_text = None
                options = []
                correct_answer = 0
                
                for line in lines:
                    if line.startswith('Question:'):
                        question_text = line.replace('Question:', '').strip()
                    elif line.startswith(('A)', 'A.', 'A:')):
                        options.append(line[2:].strip())
                    elif line.startswith(('B)', 'B.', 'B:')):
                        options.append(line[2:].strip())
                    elif line.startswith(('C)', 'C.', 'C:')):
                        options.append(line[2:].strip())
                    elif line.startswith(('D)', 'D.', 'D:')):
                        options.append(line[2:].strip())
                    elif line.startswith(('REPONSE:', 'RÉPONSE:', 'Réponse:', 'Reponse:')):
                        answer_part = line.split(':')[1].strip()
                        if answer_part:
                            answer_letter = answer_part[0].upper()
                            if answer_letter in ['A', 'B', 'C', 'D']:
                                correct_answer = ord(answer_letter) - ord('A')
                
                if question_text and len(options) >= 3:
                    while len(options) < 4:
                        options.append("Option manquante")
                    
                    questions.append({
                        'id': f'q_{difficulty}_{i-1}',
                        'type': 'multiple_choice',
                        'difficulty': difficulty,
                        'question': question_text,
                        'options': options[:4],
                        'correctAnswer': correct_answer,
                        'context': '',
                        'xpReward': xp
                    })
            except Exception as e:
                print(f"   ❌ Erreur parsing question {i}: {e}")
                continue
        
        return questions
    
    def _load_qa_model(self):
        """Charge le modèle de Question-Answering extractif"""
        if not self.qa_loaded:
            try:
                print("🤖 Chargement du modèle Question-Answering...")
                # Utiliser un modèle multilingue optimisé pour le français
                self.qa_pipeline = pipeline(
                    "question-answering",
                    model="deepset/xlm-roberta-base-squad2"
                )
                self.qa_loaded = True
                print("✅ Modèle QA chargé avec succès")
            except Exception as e:
                print(f"❌ Erreur lors du chargement du modèle QA: {e}")
                raise
    
    def _diversify_results(self, results: List[Dict], max_results: int = 3, 
                          similarity_threshold: float = 0.70) -> List[Dict]:
        """
        Sélectionne des résultats diversifiés en évitant les chunks trop similaires.
        Implémente une version simplifiée de MMR (Maximal Marginal Relevance).
        
        Args:
            results: Liste des résultats de recherche triés par score
            max_results: Nombre maximum de résultats à retourner
            similarity_threshold: Seuil de similarité cosine au-delà duquel un chunk est rejeté
            
        Returns:
            Liste de résultats diversifiés
        """
        if len(results) <= max_results:
            return results
        
        # Toujours prendre le meilleur résultat
        selected = [results[0]]
        chunk_id_0 = results[0]['metadata'].get('chunk_id', 'N/A')
        print(f"   ✅ Chunk {chunk_id_0} sélectionné (meilleur score)")
        
        # Pré-calculer tous les embeddings pour efficacité
        embeddings_cache = {}
        
        # Pour chaque résultat suivant, vérifier s'il est suffisamment différent
        for result in results[1:]:
            if len(selected) >= max_results:
                break
            
            chunk_id = result['metadata'].get('chunk_id', 'N/A')
            
            # Obtenir l'embedding du résultat candidat
            if chunk_id not in embeddings_cache:
                embeddings_cache[chunk_id] = self.embedding_model.encode([result['text']])[0]
            result_embedding = embeddings_cache[chunk_id]
            
            # Calculer la similarité maximale avec les résultats déjà sélectionnés
            max_similarity = 0.0
            most_similar_chunk = None
            
            for selected_result in selected:
                selected_chunk_id = selected_result['metadata'].get('chunk_id', 'N/A')
                
                # Obtenir l'embedding du résultat sélectionné
                if selected_chunk_id not in embeddings_cache:
                    embeddings_cache[selected_chunk_id] = self.embedding_model.encode([selected_result['text']])[0]
                selected_embedding = embeddings_cache[selected_chunk_id]
                
                # Calculer la similarité cosine
                similarity = np.dot(result_embedding, selected_embedding) / (
                    np.linalg.norm(result_embedding) * np.linalg.norm(selected_embedding)
                )
                
                if similarity > max_similarity:
                    max_similarity = similarity
                    most_similar_chunk = selected_chunk_id
            
            # Accepter le chunk seulement s'il est suffisamment différent
            if max_similarity < similarity_threshold:
                selected.append(result)
                print(f"   ✅ Chunk {chunk_id} sélectionné (similarité max: {max_similarity:.3f})")
            else:
                print(f"   ⚠️ Chunk {chunk_id} rejeté (similarité {max_similarity:.3f} > {similarity_threshold} avec Chunk {most_similar_chunk})")
        
        # Si on n'a pas assez de résultats diversifiés, prendre les meilleurs même s'ils sont similaires
        if len(selected) < max_results:
            print(f"   ⚠️ Seulement {len(selected)} chunks diversifiés trouvés, ajout des meilleurs restants")
            for result in results:
                if len(selected) >= max_results:
                    break
                if result not in selected:
                    selected.append(result)
                    chunk_id = result['metadata'].get('chunk_id', 'N/A')
                    print(f"   ➕ Chunk {chunk_id} ajouté (pour atteindre {max_results} résultats)")
        
        return selected


# Instance globale
rag_system = RAGSystem()
