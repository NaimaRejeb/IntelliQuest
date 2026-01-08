# 🎮 AI in Games - Présentation du Projet

## 📋 Vue d'ensemble

Ce projet intègre l'Intelligence Artificielle dans un environnement de jeu éducatif gamifié, combinant plusieurs systèmes d'IA avancés pour créer une expérience d'apprentissage interactive et engageante.

---

## 🧩 Architecture du Système

### Composants Principaux

```
┌─────────────────────────────────────────────────────────┐
│                  FRONTEND (React + Vite)                │
│  • Interface utilisateur interactive                   │
│  • Système de notifications XP en temps réel           │
│  • Composants gamifiés (badges, niveaux, progression)  │
└────────────────────┬────────────────────────────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
┌───────▼──────────┐    ┌────────▼────────────┐
│  Node.js Backend │    │  Python Backend     │
│  • Gamification  │    │  • RAG System       │
│  • Authentification  │  • Dungeon Master   │
│  • Base MongoDB  │    │  • Quiz AI          │
└──────────────────┘    └─────────────────────┘
```

---

## 🎯 1. Système de Quiz Intelligent avec RAG

### 🤖 Technologies IA Utilisées

#### **RAG (Retrieval-Augmented Generation)**
- **Modèle d'embeddings** : `paraphrase-multilingual-MiniLM-L12-v2` (SentenceTransformers)
  - 384 dimensions vectorielles
  - Support multilingue optimisé pour le français
  - Conversion du texte en représentations vectorielles denses

- **Recherche vectorielle** : FAISS (Facebook AI Similarity Search)
  - Index `IndexFlatL2` pour recherche par similarité cosinus
  - Temps de recherche : O(n) → ultra-rapide même avec milliers de chunks
  - Stockage persistant sur disque

- **Génération de questions** : Ollama (Mistral)
  - Modèle LLM local pour génération de QCM
  - Température contrôlée (0.7) pour équilibre créativité/précision
  - Prompts structurés pour garantir la qualité

#### **Pipeline de Traitement**

```
1. UPLOAD PDF
   ↓
2. EXTRACTION TEXTE (PyPDF2)
   ↓
3. CHUNKING INTELLIGENT
   • Chunks de 500 mots
   • Overlap de 50 mots (contexte)
   ↓
4. GÉNÉRATION EMBEDDINGS
   • sentence-transformers
   • Normalisation L2
   ↓
5. INDEXATION FAISS
   • Stockage vectoriel
   • Persistance fichier
   ↓
6. RECHERCHE HYBRIDE
   • Similarité sémantique (FAISS)
   • Recherche mots-clés (BM25)
   • Position boost pour métadonnées
   ↓
7. GÉNÉRATION QUIZ (Ollama)
   • Prompts structurés
   • Parsing intelligent
   • Validation questions
```

### 📚 Fonctionnalités

#### **Upload et Indexation de Documents**
- Support de fichiers PDF multi-pages
- Extraction automatique du texte (PyPDF2)
- Découpage en chunks avec overlap pour préserver le contexte
- Génération d'embeddings vectoriels
- Stockage dans index FAISS pour recherche rapide
- Métadonnées : nom fichier, nombre de pages, date upload, chunks

#### **Modes d'Interaction RAG**
1. **💬 Questions/Réponses** (+5 XP)
   - Posez des questions en langage naturel
   - Recherche sémantique dans les documents
   - Réponses contextuelles basées sur les passages pertinents
   - Top-5 chunks les plus pertinents

2. **📋 Résumés Automatiques** (+10 XP)
   - Génération de résumés condensés
   - Extraction des points clés
   - Vue d'ensemble rapide du contenu

3. **💡 Clarifications** (+5 XP)
   - Explication de concepts spécifiques
   - Définitions et contextes
   - Simplification de contenu complexe

#### **Génération de Quiz Multi-Niveaux**

##### **Niveaux de Difficulté**
- 🌱 **Facile** (10 XP/question)
  - Questions factuelles directes
  - Réponses explicites dans le texte
  - Compréhension littérale
  
- 🔥 **Intermédiaire** (25 XP/question)
  - Compréhension approfondie
  - Inférences simples
  - Relations entre concepts
  
- 💎 **Difficile** (50 XP/question)
  - Analyse et synthèse
  - Connexions complexes
  - Pensée critique

##### **Format des Questions**
- QCM avec 4 options (A, B, C, D)
- 5 questions par quiz
- Une seule réponse correcte
- Distracteurs plausibles générés par l'IA
- Validation immédiate après chaque réponse

##### **Feedback et Progression**
- Feedback visuel instantané (vert/rouge)
- Barre de progression en temps réel
- Score final en pourcentage
- Messages personnalisés selon performance :
  - 100% : "🎉 PARFAIT !"
  - 80-99% : "🌟 EXCELLENT !"
  - 60-79% : "👍 BIEN JOUÉ !"
  - <60% : "💪 Continuez à apprendre !"

##### **Système de Déblocage**
- Score ≥ 70% : Déblocage du niveau suivant
- Encouragement à la progression graduelle
- Historique des quiz sauvegardé en base MongoDB

---

## 🏆 2. Système de Gamification

### 🎯 Mécanique de Points (XP)

#### **Gains Automatiques d'XP**
| Action | XP Gagnés |
|--------|-----------|
| Générer un texte | +10 XP |
| Lancer un entraînement | +50 XP |
| Entraînement complété | +200 XP |
| Question RAG facile | +10 XP |
| Question RAG intermédiaire | +25 XP |
| Question RAG difficile | +50 XP |
| Poser une question (Q&A) | +5 XP |
| Générer un résumé | +10 XP |
| Clarifier un concept | +5 XP |

### 📈 Système de Niveaux

```
Niveau 1 : Débutant       →    0 XP
Niveau 2 : Apprenti       →  100 XP
Niveau 3 : Expert         →  500 XP
Niveau 4 : Maître         → 1500 XP
Niveau 5 : Légende        → 3000 XP
Niveau 6 : Titan          → 5000 XP
```

**Progression Visible** :
- Barre de progression animée
- Pourcentage jusqu'au prochain niveau
- Icône de niveau dynamique
- XP actuel / XP requis

### 🏅 Système de Badges (12 Badges)

#### **Badges Génération** ✍️
| Badge | Critère | XP Bonus | Rareté |
|-------|---------|----------|---------|
| 🎯 Premier Pas | 1 génération | +50 XP | ⚪ Commun |
| 🔥 Actif | 10 générations | +100 XP | ⚪ Commun |
| ⚡ Rapide | 50 générations | +200 XP | 💠 Rare |
| 💫 Prolifique | 100 générations | +500 XP | 💎 Épique |

#### **Badges Entraînement** 🚀
| Badge | Critère | XP Bonus | Rareté |
|-------|---------|----------|---------|
| 🚀 Scientifique | 1er entraînement | +100 XP | ⚪ Commun |
| 🧪 Chercheur | 3 entraînements | +300 XP | 💠 Rare |
| 💎 Elite | Loss < 3.0 | +500 XP | 💎 Épique |
| 👑 Perfectionniste | Loss < 2.0 | +1000 XP | 👑 Légendaire |

#### **Badges Streak** 🔥
| Badge | Critère | XP Bonus | Rareté |
|-------|---------|----------|---------|
| 📅 Régulier | 7 jours consécutifs | +300 XP | 💠 Rare |
| 🔥 Dévoué | 30 jours consécutifs | +1000 XP | 💎 Épique |

#### **Badges Niveau** 🏆
| Badge | Critère | XP Bonus | Rareté |
|-------|---------|----------|---------|
| 🏆 Légende | Niveau 5 atteint | +500 XP | 💎 Épique |
| ⭐ Titan | Niveau 6 atteint | +1000 XP | 👑 Légendaire |

### 📊 Statistiques Suivies

**Profil Utilisateur** :
- XP Total et XP du niveau actuel
- Niveau et nom du niveau
- Progression vers le prochain niveau (%)

**Métriques de Performance** :
- Nombre total de générations
- Nombre d'entraînements lancés
- Nombre d'entraînements complétés
- Meilleur Loss atteint
- Meilleur Perplexity atteint

**Engagement** :
- Streak actuel (jours consécutifs)
- Plus long streak
- Nombre de badges débloqués (sur 12)
- Historique des quiz (score, niveau, date)

### 🎨 Composants UI Réactifs

#### **LevelProgress.jsx**
- **Mode Compact** : Navbar (petit format)
  - Icône de niveau
  - Barre de progression mini
  - XP actuel
  
- **Mode Card** : Dashboard (format complet)
  - Nom du niveau
  - Barre de progression détaillée
  - Stats rapides (Générations, Entraînements, Streak)
  - XP actuel / XP requis

#### **BadgeCollection.jsx**
- Grille responsive de tous les badges
- Filtres par catégorie :
  - Génération
  - Entraînement
  - Streak
  - Niveau
  - Tous
- Badges verrouillés/débloqués avec distinction visuelle
- Indicateurs de rareté (couleurs)
- Barre de complétion globale
- Animations au survol
- Date de déblocage affichée

#### **XPNotification.jsx**
Système de notifications toast :
- 🎉 **Gain d'XP** : Notification bleue
  - "+X XP - [Raison]"
  - Animation de slide-in
  
- 🏆 **Level Up** : Notification dorée
  - "🎉 LEVEL UP ! Niveau X"
  - Animation de pulsation
  
- 🏅 **Badge débloqué** : Notification rouge
  - "🏅 Nouveau badge : [Nom]"
  - Icône du badge
  
- Auto-dismiss après 5 secondes
- Empilage multiple de notifications
- Transitions fluides

---

## 🐉 3. Dungeon Master - IA Narrative

### 🎭 Concept

Le **Dungeon Master** est une IA narrative qui génère des aventures interactives textuelles dans le style des jeux de rôle (RPG). C'est un maître de jeu virtuel qui crée des histoires dynamiques basées sur les actions du joueur.

### 🤖 Technologies IA

#### **Modèle de Langage**
- **GPT-2 Français** : `dbddv01/gpt2-french-small`
  - Modèle pré-entraîné sur corpus français
  - Génération de texte cohérent et créatif
  - Fine-tuné sur données narratives
  
#### **Architecture Hybride**
Pour garantir la stabilité et la cohérence narrative, le système utilise une approche hybride :

1. **Templates Narratifs** (Génération rapide et stable)
   - Bibliothèque de réponses pré-écrites par catégorie d'action
   - Garantit des réponses contextuellement appropriées
   - Pas de latence de génération

2. **GPT-2** (Génération créative - optionnel)
   - Pour variations et contenu unique
   - Temperature contrôlée (0.7-0.9)
   - Max tokens : 150
   - Top-p sampling (nucleus sampling) pour diversité

### 🎮 Fonctionnalités

#### **Genres d'Aventures**
Le Dungeon Master propose 4 genres différents :

1. **⚔️ Fantasy**
   - Donjons, dragons, magie
   - Quêtes héroïques
   - Univers médiéval-fantastique
   - Exemples :
     - "Tu te réveilles dans une forêt mystérieuse..."
     - "Un parchemin apparaît : 'Héros recherché...'"

2. **🚀 Science-Fiction**
   - Vaisseaux spatiaux
   - Planètes lointaines
   - Technologies futuristes
   - Exemples :
     - "Le vaisseau tremble. Alarme : 'Système défaillant'..."
     - "Capsule cryogénique. Année : 2547..."

3. **🔍 Mystère**
   - Enquêtes, détectives
   - Indices et déductions
   - Résolution d'énigmes
   - Exemples :
     - "Un cri déchire la nuit. Tu es le seul détective..."
     - "Lettre anonyme : 'Rendez-vous à minuit...'"

4. **👻 Horreur**
   - Ambiance sombre et inquiétante
   - Tension et mystère
   - Survie et exploration
   - Exemples :
     - "La porte s'ouvre lentement. Un murmure t'appelle..."
     - "Le miroir reflète une silhouette qui n'est pas la tienne..."

#### **Actions Joueur (8 catégories)**
Le joueur peut effectuer différents types d'actions :

| Action | Description | Exemples de Réponses |
|--------|-------------|----------------------|
| 🚶 Avancer | Se déplacer | "Tu avances prudemment. Un passage s'ouvre..." |
| 🔍 Examiner | Observer l'environnement | "Tu découvres des inscriptions anciennes..." |
| 💬 Parler | Interagir avec PNJ | "Une voix rauque répond : 'Qui ose ?'" |
| 🚪 Ouvrir | Fouiller, ouvrir | "Le coffre révèle des objets mystérieux..." |
| 🎯 Utiliser | Utiliser un objet | "L'objet émet une lueur vive..." |
| 🏃 Fuir | S'échapper | "Tu cours sans te retourner..." |
| ⚔️ Attaquer | Combat | "Ton attaque atteint sa cible !" |
| ⏸️ Attendre | Observer, patience | "Tu observes. La situation évolue..." |

#### **Système de Suggestions**
- Suggestions d'actions contextuelles
- Adaptation au genre de l'histoire
- Aide à la progression narrative

### 🎯 Algorithme de Génération

```python
def continue_story(context, player_action, max_length=150):
    1. Analyser l'action du joueur
       ↓
    2. Identifier la catégorie d'action
       ↓
    3. OPTION A : Utiliser template narratif
       • Sélection aléatoire dans la catégorie
       • Réponse immédiate (<1ms)
       ↓
    4. OPTION B : Générer avec GPT-2 (optionnel)
       • Construire le prompt avec historique
       • Générer avec paramètres contrôlés
       • Filtrage de la sortie
       ↓
    5. Mettre à jour l'historique
       ↓
    6. Incrémenter le compteur de tours
       ↓
    7. Retourner la continuation
```

### 📚 Historique et Contexte

- **Historique des Actions** : Mémoire de la session
  - Liste des actions précédentes
  - Cohérence narrative
  - Continuité de l'histoire

- **État de la Session** :
  - Tour actuel
  - Genre de l'aventure
  - Contexte complet pour génération

### 🎨 Interface Utilisateur

#### **Écran de Démarrage**
- Sélection du genre d'aventure
- Cartes visuelles pour chaque genre
- Animations au survol
- Bouton "Commencer l'aventure"

#### **Écran de Jeu**
- Zone de texte narrative
- Affichage de l'histoire en cours
- Historique scrollable
- Input pour actions du joueur

#### **Suggestions d'Actions**
- Boutons cliquables pour actions courantes
- Ou input libre pour créativité
- Feedback immédiat après action

---

## 🔧 Architecture Technique Détaillée

### Backend Python (`python-backend/`)

#### **app_rag.py** - Serveur RAG
```python
Flask API avec 8 endpoints :
• POST /api/rag/upload          - Upload PDF
• GET /api/rag/documents/<id>   - Liste documents
• DELETE /api/rag/delete/<id>   - Suppression
• POST /api/rag/ask             - Questions/Réponses
• POST /api/rag/summarize       - Résumés
• POST /api/rag/clarify         - Clarifications
• POST /api/rag/quiz/generate   - Génération quiz
• POST /api/rag/quiz/check      - Validation réponses
```

#### **rag_system.py** - Logique RAG (1238 lignes)
```python
Classe RAGSystem :
• extract_text_from_pdf()      - Extraction PyPDF2
• chunk_text()                 - Chunking intelligent
• add_document()               - Indexation FAISS
• search()                     - Recherche hybride
• _bm25_search()              - BM25 mots-clés
• generate_quiz_questions()   - Génération via Ollama
• parse_quiz_questions()      - Parsing et validation
• save_index() / load_index() - Persistance
```

#### **dungeon_master.py** - IA Narrative (179 lignes)
```python
Classe DungeonMaster :
• __init__()          - Initialisation modèle
• load_model()        - Chargement GPT-2
• start_adventure()   - Démarrage aventure
• continue_story()    - Continuation narrative
• story_starters      - Templates de démarrage
• action_suggestions  - Suggestions d'actions
```

### Backend Node.js (`backend/`)

#### **Modèles MongoDB**

**models/Document.js**
```javascript
{
  docId: String (unique),
  user: ObjectId (ref User),
  fileName: String,
  fileSize: Number,
  uploadDate: Date,
  chunksCount: Number,
  status: String
}
```

**models/QuizSession.js**
```javascript
{
  user: ObjectId (ref User),
  document: ObjectId (ref Document),
  difficulty: String (facile/intermédiaire/difficile),
  questions: [{
    question: String,
    options: [String],
    correctAnswer: String,
    userAnswer: String,
    isCorrect: Boolean
  }],
  score: Number,
  totalQuestions: Number,
  xpEarned: Number,
  completedAt: Date
}

Méthodes :
• calculateScore() - Calcul score et XP
```

**models/Achievement.js**
```javascript
{
  id: String (unique),
  name: String,
  description: String,
  icon: String,
  category: String (enum),
  xpReward: Number,
  rarity: String (common/rare/epic/legendary),
  requirement: {
    type: String,
    count: Number,
    value: Number
  }
}
```

**models/UserStats.js**
```javascript
{
  user: ObjectId (ref User),
  xp: Number,
  level: Number,
  totalGenerations: Number,
  totalTrainings: Number,
  completedTrainings: Number,
  bestLoss: Number,
  bestPerplexity: Number,
  currentStreak: Number,
  longestStreak: Number,
  lastActiveDate: Date,
  badges: [{
    badgeId: String,
    unlockedAt: Date,
    xpEarned: Number
  }]
}

Méthodes :
• addXp(amount, reason)      - Ajouter XP
• updateStreak()              - MAJ streak
• checkBadgeConditions()      - Vérifier badges
• getXpForNextLevel()         - XP requis
• getLevelName()              - Nom du niveau
```

#### **Routes API**

**routes/gamification.js**
```javascript
• GET /api/gamification/stats              - Stats utilisateur
• POST /api/gamification/add-xp            - Ajouter XP
• GET /api/gamification/achievements       - Liste badges
• GET /api/gamification/badges             - Badges utilisateur
• GET /api/gamification/leaderboard        - Classement global
```

**routes/rag.js** (450 lignes)
```javascript
• POST /api/rag/upload                - Upload proxy
• GET /api/rag/documents              - Liste documents
• DELETE /api/rag/delete/:docId       - Suppression
• POST /api/rag/ask                   - Question (proxy Python)
• POST /api/rag/summarize             - Résumé (proxy)
• POST /api/rag/clarify               - Clarification (proxy)
• POST /api/rag/quiz/start            - Démarrer quiz
• POST /api/rag/quiz/answer           - Répondre question
• POST /api/rag/quiz/complete         - Terminer quiz
• GET /api/rag/quiz/history           - Historique quiz
```

### Frontend React (`front-end/src/`)

#### **Composants de Gamification**

**components/LevelProgress.jsx**
```jsx
Props :
• mode: "compact" | "card"
• userStats: Object

Affichage :
• Barre de progression animée
• Icône de niveau (🌱🔥💎👑⭐🏆)
• XP actuel / requis
• Stats rapides (si mode card)
```

**components/BadgeCollection.jsx**
```jsx
State :
• achievements: Array
• selectedCategory: String
• unlockedBadges: Array

Fonctionnalités :
• Filtres par catégorie
• Grille responsive
• Badges verrouillés (grayscale + padlock)
• Badges débloqués (couleur + date)
• Barre de complétion (%)
```

**components/XPNotification.jsx**
```jsx
Props :
• notification: {type, message, xp, badge}

Types :
• "xp" : Notification bleue standard
• "levelUp" : Notification dorée animée
• "badge" : Notification rouge avec icône

Auto-dismiss : 5000ms
Animations : slide-in, pulse
```

#### **Pages RAG et Quiz**

**components/RAGInterface.jsx**
- Upload de PDFs (drag & drop)
- Sélection de documents
- Onglets : Questions / Résumés / Clarifications
- Affichage des réponses
- Historique des interactions

**components/QuizInterface.jsx**
- Sélection du niveau de difficulté
- Affichage des questions une par une
- Validation de chaque réponse
- Feedback visuel (vert/rouge)
- Barre de progression
- Écran de résultats avec statistiques

---

## 📊 Flux de Données

### Génération de Quiz - Workflow Complet

```
1. UPLOAD PDF
   Frontend → Node.js → Python backend
   • Upload fichier via FormData
   • Sauvegarde temporaire
   • Appel /api/rag/upload
   ↓
2. INDEXATION
   Python RAG System
   • Extraction texte (PyPDF2)
   • Chunking (500 mots, overlap 50)
   • Génération embeddings (SentenceTransformers)
   • Ajout à index FAISS
   • Sauvegarde métadonnées MongoDB
   ↓
3. SÉLECTION DOCUMENT + DIFFICULTÉ
   Frontend
   • User sélectionne document(s)
   • User choisit niveau (facile/inter/diff)
   • POST /api/rag/quiz/start
   ↓
4. GÉNÉRATION QUESTIONS
   Node.js → Python backend
   • Appel /api/rag/quiz/generate
   • Recherche chunks pertinents (FAISS)
   • Génération via Ollama Mistral
   • Parsing et validation questions
   • Retour 5 questions QCM
   ↓
5. SAUVEGARDE SESSION
   Node.js MongoDB
   • Création QuizSession
   • Stock questions + métadonnées
   • Retour sessionId + questions
   ↓
6. AFFICHAGE QUESTIONS
   Frontend
   • Affichage question par question
   • Radio buttons pour options
   • Bouton "Valider"
   ↓
7. SOUMISSION RÉPONSE
   Frontend → Node.js
   • POST /api/rag/quiz/answer
   • {sessionId, questionIndex, answer}
   • Validation côté serveur
   • Retour {isCorrect, correctAnswer}
   ↓
8. FEEDBACK IMMÉDIAT
   Frontend
   • Coloration verte si correct
   • Coloration rouge si incorrect
   • Affichage bonne réponse
   • MAJ progression (1/5, 2/5, ...)
   ↓
9. COMPLÉTION QUIZ
   Frontend → Node.js
   • POST /api/rag/quiz/complete
   • Calcul score final
   • Calcul XP gagné
   • MAJ UserStats (+XP)
   • Vérification badges
   • Notification Level Up si applicable
   ↓
10. ÉCRAN RÉSULTATS
    Frontend
    • Score en %
    • Réponses correctes/incorrectes
    • Total XP gagné
    • Badge(s) débloqué(s)
    • Message de félicitations
    • Bouton "Nouveau Quiz"
```

### Système XP - Workflow

```
1. ACTION UTILISATEUR
   (génération, training, quiz, etc.)
   ↓
2. DÉCLENCHEMENT XP
   Backend Route
   • Détection action
   • Calcul XP selon action
   ↓
3. AJOUT XP
   POST /api/gamification/add-xp
   • {amount, reason}
   • UserStats.addXp()
   ↓
4. CALCUL NIVEAU
   UserStats Model
   • XP total mis à jour
   • Vérification niveau actuel
   • Calcul si Level Up
   ↓
5. VÉRIFICATION BADGES
   UserStats.checkBadgeConditions()
   • Parcours de tous les badges
   • Vérification critères
   • Déblocage si conditions remplies
   ↓
6. RETOUR FRONTEND
   Response :
   {
     leveledUp: Boolean,
     previousLevel: Number,
     currentLevel: Number,
     xpGained: Number,
     totalXp: Number,
     newBadges: [Badge]
   }
   ↓
7. NOTIFICATIONS
   Frontend
   • XPNotification : "+X XP - [Raison]"
   • Si levelUp : "🎉 LEVEL UP ! Niveau X"
   • Si newBadges : "🏅 Badge : [Nom]"
   ↓
8. MAJ UI
   • Barre de progression animée
   • Niveau affiché
   • Badge collection mise à jour
```

---

## 🎓 Aspects Pédagogiques de l'IA

### 🧠 Apprentissage Adaptatif

#### **Quiz Multi-Niveaux**
Le système de quiz à 3 niveaux permet un apprentissage progressif :

- **Niveau Facile** : Renforcement des connaissances de base
  - Questions factuelles directes
  - Renforcement positif (+10 XP)
  
- **Niveau Intermédiaire** : Développement de la compréhension
  - Inférences et relations
  - Récompense modérée (+25 XP)
  
- **Niveau Difficile** : Stimulation de la pensée critique
  - Analyse et synthèse
  - Forte récompense (+50 XP)

#### **Système de Déblocage**
- Progression graduelle obligatoire
- Score minimum 70% pour déblocage
- Encouragement à la maîtrise avant progression
- Prévention du "skill jumping"

### 🎯 Motivation et Engagement

#### **Gamification Psychologique**
Le système utilise plusieurs mécaniques psychologiques :

1. **Boucle de Compulsion** (Compulsion Loop)
   ```
   Action → Récompense XP → Progression Visible → Nouvelle Action
   ```

2. **Objectifs à Court et Long Terme**
   - Court terme : Compléter un quiz (+XP)
   - Moyen terme : Débloquer un badge
   - Long terme : Atteindre niveau 6 (Titan)

3. **Feedback Immédiat**
   - Validation instantanée des réponses
   - Notifications XP en temps réel
   - Animations de progression

4. **Sentiment de Progression**
   - Barres de progression visuelles
   - Déblocage de badges (collection)
   - Niveau avec nom prestigieux
   - Classement (leaderboard)

5. **Récompenses Variables**
   - XP varient selon difficulté
   - Badges de différentes raretés
   - Level Up inattendu
   - Bonus de streak

### 📚 RAG pour Apprentissage Personnalisé

#### **Avantages Pédagogiques**
- **Contenu Personnalisé** : Quiz générés depuis VOS documents
- **Contextualisation** : Questions basées sur votre contexte d'étude
- **Flexibilité** : Support de n'importe quel domaine
- **Actualisation** : Nouveaux documents = nouvelles questions

#### **Modes Complémentaires**
- **Questions/Réponses** : Apprentissage actif, clarification de doutes
- **Résumés** : Vue d'ensemble, révision rapide
- **Clarifications** : Approfondissement de concepts

---

## 🚀 Technologies et Outils

### Intelligence Artificielle

| Composant | Technologie | Usage |
|-----------|-------------|-------|
| Embeddings | SentenceTransformers | Vectorisation de texte |
| Recherche Vectorielle | FAISS | Similarité sémantique |
| Génération Quiz | Ollama (Mistral) | Génération de QCM |
| Narrative AI | GPT-2 Français | Dungeon Master |
| Extraction PDF | PyPDF2 | Parsing de documents |

### Backend

| Composant | Technologie | Usage |
|-----------|-------------|-------|
| API Python | Flask | Endpoints RAG/Dungeon |
| API Node.js | Express | Gamification/Auth |
| Base de données | MongoDB | Persistance |
| ORM | Mongoose | Modélisation données |

### Frontend

| Composant | Technologie | Usage |
|-----------|-------------|-------|
| Framework | React | UI interactive |
| Build | Vite | Dev server rapide |
| State | Redux Toolkit | Gestion état global |
| Styling | CSS Modules | Styles scopés |

---

## 💡 Points Forts de l'Implémentation

### 🎯 Innovation

1. **RAG Éducatif Gamifié**
   - Combinaison unique de RAG + Quiz + Gamification
   - Apprentissage personnalisé via vos propres documents
   - Système de progression motivant

2. **IA Narrative Interactive**
   - Dungeon Master avec GPT-2
   - Génération d'histoires dynamiques
   - 4 genres différents

3. **Système de Badges Complet**
   - 12 badges avec critères variés
   - Raretés distinctes
   - Déblocage progressif

### 🔧 Robustesse Technique

1. **Architecture Hybride**
   - Templates + IA pour stabilité
   - Fallback sur templates si erreur GPT-2
   - Temps de réponse garantis

2. **Recherche Hybride**
   - FAISS (sémantique) + BM25 (mots-clés)
   - Position boost pour métadonnées
   - Fusion des scores (RRF)

3. **Validation et Sécurité**
   - Parsing robuste des questions
   - Validation côté serveur
   - Authentification JWT
   - Protection des routes

### 📊 Scalabilité

1. **FAISS Index**
   - Recherche O(n) ultra-rapide
   - Support de milliers de chunks
   - Persistance sur disque

2. **Lazy Loading**
   - QA pipeline chargé à la demande
   - FLAN-T5 chargé si nécessaire
   - Optimisation mémoire

3. **MongoDB**
   - Schémas optimisés
   - Index sur champs fréquents
   - Agrégations pour leaderboard

---

## 📈 Métriques et KPIs

### Engagement Utilisateur
- **Streak moyen** : Nombre de jours consécutifs
- **Taux de complétion quiz** : % quiz terminés
- **Score moyen par niveau** : Performance par difficulté
- **Badges débloqués** : % de badges obtenus

### Performance IA
- **Temps de génération quiz** : Latence Ollama
- **Qualité des questions** : Taux d'acceptation
- **Pertinence recherche** : Top-k accuracy
- **Cohérence narrative** : Feedback utilisateurs

### Progression
- **Distribution niveaux** : Répartition utilisateurs
- **XP moyen par jour** : Activité quotidienne
- **Badges par utilisateur** : Accomplissements
- **Taux de Level Up** : Progression rapide/lente

---

## 🎬 Démonstration - Scénarios d'Usage

### Scénario 1 : Étudiant en Histoire

```
1. Upload d'un PDF sur la Renaissance
   ↓
2. Système RAG indexe le document
   ↓
3. Génération de quiz niveau Facile
   Question : "En quelle année a débuté la Renaissance ?"
   Options : A) 1300  B) 1400  C) 1500  D) 1600
   ↓
4. Étudiant répond : B (correct)
   • +10 XP
   • Feedback vert
   ↓
5. Complétion quiz : 4/5 correct (80%)
   • Total : +50 XP
   • Badge "Premier Pas" débloqué : +50 XP
   • Level Up : Niveau 2 (Apprenti)
   ↓
6. Déblocage niveau Intermédiaire
```

### Scénario 2 : Développeur en Formation

```
1. Upload documentation Python
   ↓
2. Mode Questions/Réponses
   Question : "Comment fonctionne le GIL ?"
   ↓
3. Recherche FAISS trouve passages pertinents
   ↓
4. Réponse contextualisée basée sur chunks
   • +5 XP
   ↓
5. Mode Résumé
   Résumé de la documentation complète
   ↓
6. Résumé généré automatiquement
   • +10 XP
   ↓
7. Mode Clarification
   Concept : "List comprehensions"
   ↓
8. Explication détaillée générée
   • +5 XP
```

### Scénario 3 : Joueur Casual

```
1. Lancement Dungeon Master
   ↓
2. Sélection genre : Fantasy
   ↓
3. Début : "Tu te réveilles dans une forêt..."
   ↓
4. Action : "Examiner les environs"
   ↓
5. IA génère continuation :
   "Tu découvres un chemin pavé de pierres lumineuses..."
   ↓
6. Aventure se poursuit avec choix multiples
```

---

## 🔮 Évolutions Futures Possibles

### IA Avancée
- **Fine-tuning du modèle** : GPT-2 entraîné sur données spécifiques
- **Multi-modal** : Support d'images dans les PDFs
- **Speech-to-Text** : Questions vocales
- **Adaptive Learning** : IA ajuste difficulté dynamiquement

### Gamification Étendue
- **PvP Quiz** : Défis entre utilisateurs
- **Guildes/Clans** : Progression collaborative
- **Événements temporaires** : Badges limités dans le temps
- **Marketplace** : Échange de badges/récompenses

### Dungeon Master Avancé
- **Mémoire longue** : Sauvegarde d'aventures
- **Multijoueur** : Aventures collaboratives
- **Combat système** : Mécanique de RPG
- **Inventaire** : Gestion d'objets

### Analytiques
- **Dashboard enseignant** : Suivi de progression
- **Recommandations personnalisées** : IA suggère contenu
- **Détection lacunes** : Identification de faiblesses
- **Rapports automatiques** : Génération de synthèses

---

## 📚 Conclusion

Ce projet démontre l'intégration réussie de multiples technologies d'IA dans un environnement gamifié :

✅ **RAG System** : Génération de quiz personnalisés depuis PDFs
✅ **Gamification** : Système complet XP/Niveaux/Badges
✅ **Dungeon Master** : IA narrative pour aventures interactives
✅ **Architecture Robuste** : Backend Python + Node.js + React
✅ **Engagement Utilisateur** : Mécaniques psychologiques motivantes
✅ **Scalabilité** : Technologies performantes (FAISS, MongoDB)

L'approche hybride (templates + IA) garantit la stabilité tout en conservant la créativité. Le système de gamification transforme l'apprentissage en expérience ludique et motivante.

---

## 🎤 Points Clés pour la Présentation

### Messages à Retenir

1. **IA au Service de l'Apprentissage**
   - RAG personnalise le contenu
   - Quiz adaptés à VOS documents
   - 3 niveaux de difficulté progressifs

2. **Gamification Motivante**
   - 12 badges à débloquer
   - 6 niveaux de progression
   - Feedback immédiat et gratifiant

3. **IA Narrative Créative**
   - Dungeon Master génère des histoires
   - 4 genres d'aventures
   - Interactions dynamiques

4. **Architecture Technique Solide**
   - SentenceTransformers + FAISS
   - Ollama pour génération
   - MongoDB pour persistance

5. **Expérience Utilisateur Fluide**
   - Interface React moderne
   - Notifications en temps réel
   - Animations engageantes

---

### Démo Suggérée

**5 Minutes - Demo Live** :
1. **Upload PDF** (30s)
   - Drag & drop d'un document
   - Affichage indexation

2. **Génération Quiz** (2min)
   - Sélection niveau facile
   - Répondre à 2-3 questions
   - Montrer feedback visuel
   - Écran de résultats + XP

3. **Système de Badges** (1min)
   - Afficher collection
   - Montrer badge débloqué
   - Expliquer raretés

4. **Dungeon Master** (1min30)
   - Démarrer aventure Fantasy
   - 2-3 actions interactives
   - Montrer génération dynamique

**Total : ~5 minutes**

---

## 📞 Ressources Techniques

### Modèles IA Utilisés
- **SentenceTransformers** : `paraphrase-multilingual-MiniLM-L12-v2`
- **Ollama** : `mistral` (local)
- **GPT-2** : `dbddv01/gpt2-french-small`
- **FAISS** : `IndexFlatL2`

### Librairies Python
```
sentence-transformers
faiss-cpu
transformers
PyPDF2
ollama
flask
torch
numpy
```

### Stack Complet
```
Frontend : React + Vite + Redux
Backend  : Node.js + Express + Python + Flask
Database : MongoDB + Mongoose
AI/ML    : Transformers + FAISS + Ollama
```

---

**Préparé pour présentation académique - Projet NLP - Janvier 2026**
