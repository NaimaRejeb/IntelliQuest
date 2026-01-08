# Installation du projet NLP

## 1. Cloner le repo
git clone https://github.com/naimarejebb/NLP.git
cd NLP

## 2. Backend Node.js
cd backend
npm install
cp .env.example .env
npm start

## 3. Frontend
cd frontend
npm install
npm run dev

## 4. Python Backend
cd python-backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt

## 5. Télécharger les modèles (à faire séparément)
Les modèles GPT-2 et données RAG ne sont pas sur Git.
Téléchargez-les depuis [lien Google Drive / Hugging Face]