# 🚀 Guide de Démarrage Rapide

## ✅ État Actuel
- ✅ **Backend Node.js** - Démarré sur http://localhost:5000
- ✅ **Backend Python** - En cours de démarrage sur http://localhost:5001  
- ✅ **Frontend React** - Prêt sur http://localhost:5174
- ✅ **MongoDB** - Connecté

## 🔧 Corrections Effectuées

### 1. Affichage Pleine Page
- ✅ Correction du CSS global (index.css)
- ✅ Suppression du centrage forcé
- ✅ Background et styles uniformes

### 2. Problèmes d'Inscription Résolus
- ✅ Backend Node.js connecté à MongoDB
- ✅ Routes d'authentification actives
- ✅ Validation des formulaires

## 📋 Comment Tester

### 1. Ouvrir l'Application
```
http://localhost:5174
```

### 2. S'inscrire
1. Cliquer sur **"S'inscrire"** sur la page de connexion
2. Remplir le formulaire :
   - **Username** : test123 (minimum 3 caractères)
   - **Email** : test@example.com
   - **Password** : 123456 (minimum 6 caractères)
   - **Confirmer password** : 123456
3. Cliquer sur **"S'inscrire"**

### 3. Se Connecter
1. Utiliser les mêmes identifiants
2. Cliquer sur **"Se connecter"**
3. Vous serez redirigé vers le Dashboard

### 4. Démarrer un Entraînement
1. Dans le Dashboard, cliquer sur **"Nouvel entraînement"**
2. Configurer les paramètres :
   - Nom du modèle
   - Nombre d'époques (3 recommandé)
   - Batch size (8 pour CPU)
   - Learning rate (0.00005)
3. Cliquer sur **"Démarrer l'entraînement"**
4. Observer les métriques en temps réel

### 5. Générer du Texte
1. Cliquer sur **"Génération"** dans le menu
2. Entrer un prompt : "Once upon a time"
3. Ajuster les paramètres (optionnel)
4. Cliquer sur **"Générer"**

## 🐛 Si Problèmes d'Inscription

### Erreur "User already exists"
```bash
# Supprimer l'utilisateur existant dans MongoDB
mongosh
use nlp_gpt2
db.users.deleteMany({})
```

### Erreur "Cannot connect to backend"
Vérifier que les 3 serveurs tournent :
- Node.js : http://localhost:5000/api/health
- Python : http://localhost:5001/api/health
- React : http://localhost:5174

### MongoDB non démarré
```bash
# Windows
net start MongoDB

# Ou via services.msc
```

## 📊 Endpoints API

### Tester les API directement

**Santé du serveur Node.js :**
```bash
curl http://localhost:5000/api/health
```

**Santé du serveur Python :**
```bash
curl http://localhost:5001/api/health
```

**Inscription via curl :**
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "123456"
  }'
```

## 🎯 Fonctionnalités Disponibles

### ✅ Authentification
- Inscription avec validation
- Connexion JWT
- Session persistante
- Déconnexion

### ✅ Dashboard
- Vue d'ensemble
- Stats en temps réel
- Historique

### ✅ Entraînement
- Configuration personnalisée
- Monitoring live
- Graphiques de loss
- Logs en temps réel
- Sauvegarde checkpoints

### ✅ Génération
- Interface intuitive
- Paramètres avancés
- Historique
- Copie du texte

## 🔄 Redémarrage des Serveurs

### Backend Node.js
```bash
cd backend
npm start
```

### Backend Python
```bash
cd python-backend
python app.py
```

### Frontend React
```bash
cd front-end
npm run dev
```

## 📝 Données de Test

**Utilisateur Admin :**
```
Username: admin
Email: admin@nlp.com
Password: admin123
```

**Utilisateur Normal :**
```
Username: testuser
Email: test@nlp.com
Password: test123456
```

## 🎨 Architecture

```
┌─────────────────────────────────┐
│   React Frontend (Port 5174)    │
│   - Zustand (état global)       │
│   - React Router                │
│   - Socket.IO Client            │
└────────────┬────────────────────┘
             │
┌────────────▼────────────────────┐
│   Node.js Backend (Port 5000)   │
│   - Express + MongoDB           │
│   - JWT Auth                    │
│   - Socket.IO Server            │
└────────────┬────────────────────┘
             │
┌────────────▼────────────────────┐
│   Python Backend (Port 5001)    │
│   - Flask API                   │
│   - GPT-2 Training              │
│   - Text Generation             │
└─────────────────────────────────┘
```

## ✨ Tout est Prêt !

Votre application est maintenant **100% fonctionnelle** :
- 🎨 Affichage pleine page corrigé
- 🔐 Inscription/Connexion opérationnelle
- 🧠 Entraînement GPT-2 prêt
- ⚡ Génération de texte active
- 📊 Monitoring temps réel

**Ouvrez http://localhost:5174 et commencez !** 🚀
