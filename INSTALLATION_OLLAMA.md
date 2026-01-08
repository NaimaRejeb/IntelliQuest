# Installation et Configuration d'Ollama pour la Reformulation RAG

## 🚀 Installation d'Ollama

### 1. Télécharger Ollama
- Allez sur https://ollama.ai/download
- Téléchargez la version Windows
- Installez le fichier `.exe`

### 2. Télécharger un modèle (choisissez-en un)

#### Option A : Mistral (Recommandé - Bon en français)
```bash
ollama pull mistral
```

#### Option B : Llama 3.2 (Plus léger)
```bash
ollama pull llama3.2
```

#### Option C : Phi-3 (Très rapide, plus petit)
```bash
ollama pull phi3
```

### 3. Vérifier l'installation
```bash
ollama list
```

Vous devriez voir le modèle téléchargé.

### 4. Tester Ollama
```bash
ollama run mistral "Bonjour, comment vas-tu ?"
```

## 🔧 Configuration dans le projet

Ollama démarre automatiquement sur `http://localhost:11434`

Votre code Python utilisera cette API locale pour reformuler les réponses du RAG.

## 📊 Comparaison des modèles

| Modèle | Taille | Vitesse | Qualité FR | Recommandation |
|--------|--------|---------|------------|----------------|
| **mistral** | ~4GB | Moyen | ⭐⭐⭐⭐⭐ | Meilleur choix |
| **llama3.2** | ~2GB | Rapide | ⭐⭐⭐⭐ | Si RAM limitée |
| **phi3** | ~2GB | Très rapide | ⭐⭐⭐ | Si vitesse prioritaire |

## ✅ Utilisation

Une fois installé, votre RAG utilisera automatiquement Ollama pour reformuler les réponses de manière naturelle et contextuelle.
