# Script pour arrêter tous les serveurs du projet NLP

Write-Host "🛑 Arrêt des serveurs en cours..." -ForegroundColor Yellow
Write-Host ""

# Arrêter tous les processus Node.js
Write-Host "📦 Arrêt des serveurs Node.js..." -ForegroundColor Cyan
$nodeProcesses = Get-Process -Name node -ErrorAction SilentlyContinue
if ($nodeProcesses) {
    $nodeProcesses | ForEach-Object {
        Stop-Process -Id $_.Id -Force
        Write-Host "   ✓ Processus Node.js $($_.Id) arrêté" -ForegroundColor Green
    }
}
else {
    Write-Host "   ℹ Aucun processus Node.js en cours" -ForegroundColor Gray
}

# Arrêter tous les processus Python
Write-Host ""
Write-Host "🐍 Arrêt des serveurs Python..." -ForegroundColor Cyan
$pythonProcesses = Get-Process -Name python -ErrorAction SilentlyContinue
if ($pythonProcesses) {
    $pythonProcesses | ForEach-Object {
        Stop-Process -Id $_.Id -Force
        Write-Host "   ✓ Processus Python $($_.Id) arrêté" -ForegroundColor Green
    }
}
else {
    Write-Host "   ℹ Aucun processus Python en cours" -ForegroundColor Gray
}

# Vérifier les ports spécifiques
Write-Host ""
Write-Host "🔍 Vérification des ports..." -ForegroundColor Cyan

$ports = @(5000, 5001, 5173)
foreach ($port in $ports) {
    $connection = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
    if ($connection) {
        $processId = $connection.OwningProcess | Select-Object -First 1
        if ($processId -and $processId -ne 0) {
            try {
                Stop-Process -Id $processId -Force -ErrorAction Stop
                Write-Host "   ✓ Port $port libéré (PID: $processId)" -ForegroundColor Green
            }
            catch {
                Write-Host "   ⚠ Impossible de libérer le port $port" -ForegroundColor Yellow
            }
        }
    }
    else {
        Write-Host "   ✓ Port $port disponible" -ForegroundColor Green
    }
}

Write-Host ""
Write-Host "✅ Tous les serveurs ont été arrêtés!" -ForegroundColor Green
Write-Host ""
Write-Host "📝 Pour redémarrer les serveurs:" -ForegroundColor Yellow
Write-Host "   1. Terminal 1: cd backend ; npm start" -ForegroundColor White
Write-Host "   2. Terminal 2: cd python-backend ; python run.py" -ForegroundColor White
Write-Host "   3. Terminal 3: cd front-end ; npm run dev" -ForegroundColor White
Write-Host ""
