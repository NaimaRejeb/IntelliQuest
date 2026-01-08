# 🚀 Installation du Système RAG avec Quiz Gamifié

## 📋 Nouvelles Fonctionnalités

### 1. **Système RAG (Retrieval-Augmented Generation)**
- Upload de fichiers PDF
- Indexation automatique avec embeddings (sentence-transformers)
- Recherche vectorielle avec FAISS
- 3 modes d'interaction :
  - 📝 **Questions/Réponses** : Posez des questions sur vos documents
  - 📚 **Résumés** : Générez des résumés automatiques
  - 💡 **Clarifications** : Clarifiez des concepts spécifiques

### 2. **Système de Quiz Gamifié**
- 3 niveaux de difficulté :
  - 🌱 **Facile** : 10 XP par question
  - 🔥 **Intermédiaire** : 25 XP par question
  - 💎 **Difficile** : 50 XP par question
- Questions générées automatiquement depuis vos PDFs
- Progression par niveaux
- Messages de félicitations personnalisés
- Intégration complète avec le système de gamification existant

---

## 🔧 Installation

### 1. Backend Python - Nouvelles Dépendances

```bash
cd python-backend
conda activate nlp-env

# Installer les nouvelles bibliothèques
pip install PyPDF2
pip install sentence-transformers
pip install faiss-cpu
pip install numpy
```

**Note :** Si vous avez un GPU NVIDIA, installez `faiss-gpu` au lieu de `faiss-cpu` pour de meilleures performances.

**Bibliothèques ajoutées :**
- **PyPDF2** : Extraction de texte depuis les PDFs
- **sentence-transformers** : Modèle d'embeddings multilingue
- **faiss-cpu** : Recherche vectorielle ultra-rapide
- **numpy** : Calculs matriciels

---

### 2. Backend Node.js - Nouvelles Dépendances

```bash
cd backend
npm install express-fileupload form-data
```

**Bibliothèques ajoutées :**
- **express-fileupload** : Gestion des uploads de fichiers
- **form-data** : Construction de formulaires multipart

---

### 3. Frontend - Aucune nouvelle dépendance

Toutes les dépendances frontend nécessaires sont déjà installées ! ✅

---

## 🗂️ Nouveaux Fichiers Créés

### Backend Python
- `python-backend/rag_system.py` - Système RAG complet
- Routes RAG ajoutées dans `python-backend/app.py`

### Backend Node.js
- `backend/models/Document.js` - Modèle MongoDB pour documents
- `backend/models/QuizSession.js` - Modèle MongoDB pour sessions de quiz
- `backend/routes/rag.js` - Routes API pour RAG et Quiz

### Frontend
- `front-end/src/components/RAGInterface.jsx` - Interface RAG
- `front-end/src/components/RAGInterface.css` - Styles RAG
- `front-end/src/components/QuizMode.jsx` - Interface Quiz
- `front-end/src/components/QuizMode.css` - Styles Quiz

---

## 🚀 Démarrage

### 1. Démarrer tous les serveurs

**Terminal 1 - Backend Node.js :**
```bash
cd backend
npm start
```

**Terminal 2 - Backend Python :**
```bash
cd python-backend
conda activate nlp-env
python run.py
```

**Terminal 3 - Frontend :**
```bash
cd front-end
npm run dev
```

---

## 📖 Guide d'Utilisation

### Utilisation du RAG Assistant

1. **Accéder à l'interface**
   - Cliquez sur "RAG Assistant" dans la navbar
   
2. **Upload d'un PDF**
   - Cliquez sur "Upload PDF"
   - Sélectionnez votre fichier PDF
   - Attendez l'indexation (automatique)
   - Le document apparaît dans la liste
   
3. **Sélectionner des documents**
   - Cliquez sur les documents que vous voulez utiliser
   - Plusieurs documents peuvent être sélectionnés
   
4. **Choisir un mode**
   - **Poser une Question** : Tapez votre question et obtenez une réponse
   - **Résumer** : Générez un résumé des documents sélectionnés
   - **Clarifier** : Entrez un concept pour obtenir une clarification
   
5. **Gains XP**
   - Question : +5 XP
   - Résumé : +10 XP
   - Clarification : +10 XP

---

### Utilisation du Quiz

1. **Accéder au Quiz**
   - Cliquez sur "Quiz" dans la navbar
   
2. **Sélectionner des documents**
   - Choisissez les documents sur lesquels vous voulez être interrogé
   
3. **Choisir la difficulté**
   - 🌱 **Facile** : Questions simples (10 XP/question)
   - 🔥 **Intermédiaire** : Compréhension (25 XP/question)
   - 💎 **Difficile** : Analyse (50 XP/question)
   
4. **Démarrer le Quiz**
   - 5 questions sont générées automatiquement
   - Sélectionnez votre réponse
   - Feedback immédiat (correct/incorrect)
   - XP gagnés en direct
   
5. **Résultats**
   - Score global (%)
   - Nombre de réponses correctes
   - Total XP gagnés
   - Message de félicitations
   - Suggestion de niveau suivant (si score ≥ 70%)

---

## 🎯 Flux de Progression

### Débutant → Expert
1. **Niveau Facile** : Familiarisation avec les documents
2. **Score ≥ 70%** : Déblocage du niveau Intermédiaire
3. **Niveau Intermédiaire** : Compréhension approfondie
4. **Score ≥ 70%** : Déblocage du niveau Difficile
5. **Niveau Difficile** : Maîtrise complète (50 XP/question !)

---

## 🏆 Intégration avec la Gamification

Le système RAG + Quiz est **entièrement intégré** avec le système de gamification existant :

- ✅ Gains XP automatiques
- ✅ Level Up possible via le Quiz
- ✅ Déblocage de badges (si atteinte de milestones)
- ✅ Streak maintenu par l'activité
- ✅ Notifications XP en temps réel

---

## 📊 Stockage des Données

### MongoDB Collections
- **documents** : Métadonnées des PDFs uploadés
- **quizsessions** : Historique des quiz et résultats

### FAISS Index
- **Stockage local** : `python-backend/rag_storage/`
- **faiss_index.bin** : Index vectoriel
- **documents.pkl** : Chunks de texte et métadonnées

### Fichiers PDF
- **Stockage local** : `python-backend/uploads/`
- Nommés avec format : `{docId}_{filename}.pdf`

---

## 🔍 Fonctionnalités Techniques

### Système RAG
- **Modèle d'embeddings** : `paraphrase-multilingual-MiniLM-L12-v2`
- **Dimension** : 384
- **Chunking** : 500 mots avec overlap de 50 mots
- **Top-K retrieval** : 3-5 chunks les plus pertinents

### Génération de Questions
- Questions adaptées à la difficulté
- Basées sur le contenu réel des documents
- 4 options de réponse par question
- Validation côté serveur

---

## 🐛 Dépannage

### Erreur lors de l'upload de PDF
```
Solution : Vérifiez que le dossier uploads/ existe dans python-backend/
Commande : mkdir python-backend/uploads
```

### Erreur FAISS
```
Solution : Installez la version CPU ou GPU selon votre matériel
CPU : pip install faiss-cpu
GPU : pip install faiss-gpu
```

### Erreur sentence-transformers
```
Solution : Le modèle doit être téléchargé au premier lancement
Temps de téléchargement : ~2-3 minutes
Taille : ~100MB
```

### Upload bloqué
```
Solution : Vérifiez la limite de taille dans backend/server.js
Par défaut : 50MB maximum
```

---

## 📈 Performance

### Temps de traitement
- **Upload PDF** : 5-15 secondes (selon taille)
- **Indexation** : 10-30 secondes (selon nombre de pages)
- **Recherche RAG** : <1 seconde
- **Génération quiz** : 2-5 secondes

### Optimisations
- Cache des embeddings
- Index FAISS optimisé
- Chunking intelligent
- Batch processing

---

## 🎨 Interface Utilisateur

### RAG Assistant
- Design moderne avec gradient violet/rose
- Upload par drag & drop
- Sélection multiple de documents
- 3 modes clairement séparés
- Affichage des XP gagnés

### Quiz Mode
- Cartes de difficulté animées
- Barre de progression en temps réel
- Feedback visuel immédiat (vert/rouge)
- Écran de résultats avec statistiques
- Animations fluides

---

## 🚀 Prochaines Améliorations Possibles

1. **RAG Plus Avancé**
   - Intégration avec GPT-2 fine-tuné
   - Réponses génératives (pas juste extractives)
   - Multi-modal (images dans les PDFs)

2. **Quiz Plus Sophistiqué**
   - Questions ouvertes (pas juste QCM)
   - Mode compétition (leaderboard)
   - Badges spécifiques au quiz
   - Historique détaillé

3. **Fonctionnalités Additionnelles**
   - Partage de documents entre utilisateurs
   - Quiz collaboratifs
   - Export des résumés en PDF
   - Annotations dans les documents

---

## ✅ Checklist de Vérification

- [ ] Backend Node.js démarré (port 5000)
- [ ] Backend Python démarré (port 5001)
- [ ] MongoDB actif (port 27017)
- [ ] Frontend démarré (port 5173)
- [ ] Dépendances Python installées
- [ ] Dépendances Node.js installées
- [ ] Accès à l'interface web
- [ ] Upload de PDF fonctionne
- [ ] Génération de quiz fonctionne
- [ ] XP bien ajoutés

---

## 📞 Support

En cas de problème :
1. Vérifiez les logs des 3 serveurs
2. Consultez la console du navigateur (F12)
3. Vérifiez la connexion MongoDB
4. Testez les endpoints API avec curl/Postman

**Endpoints à tester :**
```bash
# Health check Python
curl http://localhost:5001/api/health

# Health check Node.js
curl http://localhost:5000/api/health

# Liste des documents (avec auth)
curl http://localhost:5000/api/rag/documents -H "Authorization: Bearer YOUR_TOKEN"
```

---

**Bon apprentissage et bon quiz ! 🎓🚀**
