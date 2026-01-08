#Exécution
# NLP Project

## Installation

### Backend (Node.js)
```bash
cd backend
npm install
cp .env.example .env
npm start
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Python Backend
```bash
cd python-backend
python -m venv venv
source venv/bin/activate  # Sur Windows: venv\Scripts\activate
pip install -r requirements.txt
python app_rag.py
```

# 🤖 NLP GPT-2 Training Dashboard

Application web full-stack MERN pour l'entraînement et la génération de texte avec GPT-2, incluant un tableau de bord en temps réel pour monitorer les sessions d'entraînement.

## 📋 Description

Ce projet intègre un modèle GPT-2 personnalisé dans une application web moderne avec :
- Interface utilisateur React interactive
- Authentification JWT sécurisée
- Monitoring en temps réel de l'entraînement via WebSocket
- Backend Python Flask pour l'entraînement de modèles
- Backend Node.js Express comme API Gateway
- Base de données MongoDB pour la persistance

## 🏗️ Architecture

```
┌─────────────────┐
│  React Frontend │  Port 5173
│   (Vite + Zustand)
└────────┬────────┘
         │ HTTP + WebSocket
         ▼
┌─────────────────┐
│ Node.js Backend │  Port 5000
│  (Express + JWT)
└────────┬────────┘
         │
    ┌────┴────┬──────────────┐
    ▼         ▼              ▼
┌────────┐ ┌──────────┐ ┌──────────────┐
│MongoDB │ │ Socket.IO│ │Python Backend│ Port 5001
│        │ │          │ │  (Flask + GPT-2)
└────────┘ └──────────┘ └──────────────┘
```

## ✨ Fonctionnalités

### Authentification
- 🔐 Inscription et connexion utilisateur
- 🎫 Authentification JWT avec tokens persistants
- 👤 Gestion de profils utilisateurs

### Entraînement de Modèles
- 🚀 Configuration personnalisée de l'entraînement GPT-2
- 📊 Monitoring en temps réel des métriques (loss, perplexité, etc.)
- 📈 Graphiques de progression avec Recharts
- ⏸️ Pause/reprise des sessions d'entraînement
- 📜 Logs en direct dans l'interface

### Génération de Texte
- ✍️ Génération de texte avec le modèle entraîné
- ⚙️ Paramètres ajustables (temperature, top_k, top_p, etc.)
- 💾 Historique des générations

### Dashboard
- 📊 Statistiques globales
- 📅 Historique des entraînements
- 🎯 Vue d'ensemble des performances

## 🛠️ Technologies

### Frontend
- **React 18.2.0** - Bibliothèque UI
- **Vite 5.0.8** - Build tool et dev server
- **Zustand 4.4.7** - State management
- **React Router 6.20.1** - Routing
- **Socket.IO Client 4.6.1** - Communication temps réel
- **Recharts 2.10.3** - Visualisation de données
- **Axios 1.6.2** - Requêtes HTTP
- **Lucide React 0.294.0** - Icônes

### Backend Node.js
- **Express** - Framework web
- **MongoDB + Mongoose** - Base de données
- **JWT (jsonwebtoken)** - Authentification
- **Bcrypt** - Hachage de mots de passe
- **Socket.IO** - WebSocket server
- **CORS** - Gestion des origines croisées

### Backend Python
- **Flask** - Framework web
- **Flask-SocketIO** - WebSocket support
- **Transformers 4.57.3** - Bibliothèque Hugging Face
- **PyTorch 2.9.1** - Framework deep learning
- **Datasets 4.4.1** - Chargement de datasets
- **Accelerate 1.12.0** - Optimisation d'entraînement
- **Waitress** - Serveur WSGI pour Windows

## 📦 Installation

### Prérequis
- **Node.js** 16+ et npm
- **Python** 3.8+ avec conda
- **MongoDB** installé et en cours d'exécution
- **Git**

### 1. Cloner le projet
```bash
git clone <votre-repo>
cd NLP
```

### 2. Configuration Backend Node.js
```bash
cd backend
npm install
```

Créer un fichier `.env` :
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/Mern_s1
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=7d
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

### 3. Configuration Backend Python
```bash
cd python-backend
pip install -r requirements.txt
```

Créer un fichier `.env` :
```env
FLASK_APP=app.py
FLASK_ENV=development
PORT=5001
NODE_BACKEND_URL=http://localhost:5000
MODEL_DIR=../custom_gpt2/model
TOKENIZER_DIR=../custom_gpt2/tokenizer
DATA_DIR=../data
```

### 4. Configuration Frontend
```bash
cd front-end
npm install
```

Créer un fichier `.env` :
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

## 🚀 Lancement

### Démarrer MongoDB
```bash
# Windows
mongod

# Linux/Mac
sudo systemctl start mongodb
```

### Démarrer les 3 serveurs

**Terminal 1 - Backend Node.js :**
```bash
cd backend
npm start
```

**Terminal 2 - Backend Python :**
```bash
cd python-backend
start.bat  # Windows
# OU
python run.py  # Linux/Mac
```

**Terminal 3 - Frontend React :**
```bash
cd front-end
npm run dev
```

### Accéder à l'application
Ouvrez votre navigateur : **http://localhost:5173**

## 📋 Guide de Démarrage Rapide

1. **Créer un compte** : Inscription via `/register`
2. **Se connecter** : Login avec vos identifiants
3. **Configurer l'entraînement** : Aller à "Nouvel Entraînement"
4. **Monitorer en temps réel** : Voir les métriques et logs live
5. **Générer du texte** : Utiliser le modèle entraîné

## 📁 Structure du Projet

```
NLP/
├── backend/                    # Backend Node.js Express
│   ├── config/
│   │   └── db.js              # Configuration MongoDB
│   ├── models/
│   │   ├── User.js            # Modèle utilisateur
│   │   ├── Training.js        # Modèle session d'entraînement
│   │   └── Generation.js      # Modèle génération de texte
│   ├── routes/
│   │   ├── auth.js            # Routes authentification
│   │   ├── training.js        # Routes entraînement
│   │   └── model.js           # Routes génération
│   ├── middleware/
│   │   └── auth.js            # Middleware JWT
│   ├── server.js              # Point d'entrée
│   └── .env
│
├── python-backend/             # Backend Python Flask
│   ├── app.py                 # API Flask + TrainingManager
│   ├── run.py                 # Lanceur avec Waitress
│   ├── start.bat              # Script de lancement Windows
│   ├── requirements.txt       # Dépendances Python
│   └── .env
│
├── front-end/                  # Frontend React
│   ├── src/
│   │   ├── components/        # Composants React
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── TrainingStart.jsx
│   │   │   ├── TrainingMonitor.jsx
│   │   │   ├── TextGeneration.jsx
│   │   │   ├── Navbar.jsx
│   │   │   └── PrivateRoute.jsx
│   │   ├── store/             # État global Zustand
│   │   │   ├── authStore.js
│   │   │   ├── trainingStore.js
│   │   │   └── modelStore.js
│   │   ├── services/          # Services API
│   │   │   ├── api.js
│   │   │   ├── apiService.js
│   │   │   └── socketService.js
│   │   ├── App.jsx            # Composant principal
│   │   └── main.jsx           # Point d'entrée
│   ├── package.json
│   └── .env
│
├── custom_gpt2/                # Modèles GPT-2 entraînés
│   ├── model/
│   │   ├── checkpoint-1000/
│   │   └── checkpoint-1500/
│   └── tokenizer/
│
├── data/                       # Datasets
│   └── wikitext/
│
├── python_gpt_train.py         # Script d'entraînement standalone
└── README.md
```

## 🔧 Configuration de l'Entraînement

Dans l'interface web, vous pouvez configurer :
- **Dataset** : wikitext-2, wikitext-103, ou custom
- **Epochs** : Nombre d'itérations complètes
- **Batch Size** : Taille des lots d'entraînement
- **Learning Rate** : Taux d'apprentissage
- **Max Length** : Longueur maximale des séquences
- **Save Steps** : Fréquence de sauvegarde

## 📊 Métriques Surveillées

- **Loss** : Perte d'entraînement
- **Perplexity** : Perplexité du modèle
- **Learning Rate** : Taux d'apprentissage actuel
- **Training Speed** : Exemples/seconde
- **GPU Memory** : Utilisation mémoire (si GPU disponible)

## 🐛 Dépannage

### Le backend Python ne démarre pas
**Erreur `forrtl: error (200)`**
- Utilisez `start.bat` au lieu de `python app.py`
- Lancez dans une fenêtre CMD séparée

### Port déjà utilisé
```bash
# Windows - Trouver le PID
netstat -ano | findstr :5000

# Tuer le processus
taskkill /PID <PID> /F
```

### MongoDB ne se connecte pas
- Vérifiez que MongoDB est démarré : `mongod`
- Vérifiez l'URI dans `backend/.env`

### Frontend blanc
- Vérifiez la console navigateur (F12)
- Assurez-vous que les 3 serveurs tournent
- Vérifiez les variables d'environnement `.env`

### Erreur "Failed to start training on Python backend"
- Le serveur Python Flask n'est pas démarré
- Lancez `cd python-backend; start.bat`
- Vérifiez avec : `curl http://localhost:5001/api/health`

## 🔐 Sécurité

⚠️ **Important pour la production :**
- Changez `JWT_SECRET` dans `backend/.env`
- Utilisez HTTPS
- Configurez des variables d'environnement sécurisées
- Activez la validation des entrées
- Limitez les taux de requêtes (rate limiting)

## 📝 API Endpoints

### Authentification
- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion
- `GET /api/auth/me` - Profil utilisateur

### Entraînement
- `POST /api/training/start` - Démarrer entraînement
- `POST /api/training/:id/stop` - Arrêter entraînement
- `GET /api/training/:id` - Détails entraînement
- `GET /api/training` - Liste entraînements

### Génération
- `POST /api/model/generate` - Générer du texte
- `GET /api/model/generations` - Historique générations

### Python Backend
- `GET /api/health` - Health check
- `POST /api/train/start` - Lancer entraînement
- `POST /api/train/stop` - Stopper entraînement
- `POST /api/generate` - Générer texte

## 🤝 Contribution

Les contributions sont les bienvenues ! N'hésitez pas à :
1. Fork le projet
2. Créer une branche (`git checkout -b feature/AmazingFeature`)
3. Commit vos changements (`git commit -m 'Add AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrir une Pull Request

## 📄 Licence

Ce projet est sous licence MIT.

## 👥 Auteurs

Développé avec ❤️ pour l'apprentissage automatique et le NLP.

## 🙏 Remerciements

- [Hugging Face Transformers](https://huggingface.co/transformers/)
- [OpenAI GPT-2](https://openai.com/research/gpt-2)
- [React](https://react.dev/)
- [MongoDB](https://www.mongodb.com/)
- [Flask](https://flask.palletsprojects.com/)

---

**Note :** Ce projet est à des fins éducatives. Pour une utilisation en production, des modifications de sécurité et d'optimisation sont nécessaires.
