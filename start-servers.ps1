# Script pour démarrer tous les serveurs du projet NLP

Write-Host "🚀 Démarrage des serveurs NLP..." -ForegroundColor Cyan
Write-Host ""

# Vérifier que nous sommes dans le bon répertoire
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot

# Fonction pour vérifier si un port est utilisé
function Test-Port {
    param([int]$Port)
    $connection = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
    return $null -ne $connection
}

# Vérifier et arrêter les processus existants si nécessaire
Write-Host "🔍 Vérification des ports..." -ForegroundColor Yellow

if (Test-Port 5000) {
    Write-Host "   ⚠ Port 5000 occupé - arrêt du processus..." -ForegroundColor Yellow
    $proc = Get-NetTCPConnection -LocalPort 5000 | Select-Object -First 1 -ExpandProperty OwningProcess
    Stop-Process -Id $proc -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1
}

if (Test-Port 5001) {
    Write-Host "   ⚠ Port 5001 occupé - arrêt du processus..." -ForegroundColor Yellow
    $proc = Get-NetTCPConnection -LocalPort 5001 | Select-Object -First 1 -ExpandProperty OwningProcess
    Stop-Process -Id $proc -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1
}

if (Test-Port 5173) {
    Write-Host "   ⚠ Port 5173 occupé - arrêt du processus..." -ForegroundColor Yellow
    $proc = Get-NetTCPConnection -LocalPort 5173 | Select-Object -First 1 -ExpandProperty OwningProcess
    Stop-Process -Id $proc -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1
}

Write-Host "   ✓ Tous les ports sont disponibles" -ForegroundColor Green
Write-Host ""

# Démarrer le backend Node.js
Write-Host "📦 Démarrage du backend Node.js (port 5000)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$projectRoot\backend'; npm start" -WindowStyle Normal
Start-Sleep -Seconds 3

# Démarrer le backend Python
Write-Host "🐍 Démarrage du backend Python (port 5001)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$projectRoot\python-backend'; python run.py" -WindowStyle Normal
Start-Sleep -Seconds 3

# Démarrer le frontend
Write-Host "⚛️  Démarrage du frontend React (port 5173)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$projectRoot\front-end'; npm run dev" -WindowStyle Normal

Write-Host ""
Write-Host "✅ Tous les serveurs sont en cours de démarrage!" -ForegroundColor Green
Write-Host ""
Write-Host "📍 URLs:" -ForegroundColor Yellow
Write-Host "   Frontend:        http://localhost:5173" -ForegroundColor White
Write-Host "   Backend Node:    http://localhost:5000" -ForegroundColor White
Write-Host "   Backend Python:  http://localhost:5001" -ForegroundColor White
Write-Host ""
Write-Host "💡 Attendez quelques secondes que tous les serveurs démarrent..." -ForegroundColor Gray
Write-Host ""
