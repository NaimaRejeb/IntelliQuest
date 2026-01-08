@echo off
echo ========================================
echo Installation Ollama pour RAG
echo ========================================
echo.

echo Etape 1: Installation du package Python ollama
python -m pip install ollama

echo.
echo ========================================
echo Installation terminee !
echo ========================================
echo.
echo Prochaines etapes :
echo.
echo 1. Telechargez Ollama depuis https://ollama.ai/download
echo 2. Installez Ollama sur Windows
echo 3. Ouvrez un nouveau terminal et executez :
echo    ollama pull mistral
echo.
echo 4. Verifiez l'installation :
echo    ollama list
echo.
echo 5. Testez Ollama :
echo    ollama run mistral "Bonjour"
echo.
echo Une fois Ollama installe, votre RAG utilisera
echo automatiquement la reformulation intelligente !
echo.
pause
