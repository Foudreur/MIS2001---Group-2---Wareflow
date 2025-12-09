# MIS 2 Application Unified Startup Script (PowerShell)
# This script starts all services in the correct order with proper port management

Write-Host "🚀 Starting MIS 2 Application..." -ForegroundColor Green
Write-Host "==================================" -ForegroundColor Yellow

# Function to check if port is available
function Test-PortAvailable {
    param([int]$Port)
    
    try {
        $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Any, $Port)
        $listener.Start()
        $listener.Stop()
        Write-Host "✅ Port $Port is available" -ForegroundColor Green
        return $true
    } catch {
        Write-Host "❌ Port $Port is already in use" -ForegroundColor Red
        return $false
    }
}

# Function to kill processes on specific ports
function Stop-PortProcesses {
    param([int]$Port)
    
    Write-Host "🛑 Killing processes on port $Port..." -ForegroundColor Yellow
    
    # Find processes using the port
    $processes = netstat -ano | findstr ":$Port" | findstr "LISTENING"
    
    foreach ($process in $processes) {
        $pid = ($process -split '\s+')[-1]
        if ($pid -and $pid -ne "PID") {
            Write-Host "Stopping process PID: $pid" -ForegroundColor Yellow
            taskkill /F /PID $pid 2>$null
        }
    }
    
    Start-Sleep -Seconds 2
}

# Check and clean ports
Write-Host "🔍 Checking port availability..." -ForegroundColor Cyan

if (-not (Test-PortAvailable -Port 5000)) { Stop-PortProcesses -Port 5000 }
if (-not (Test-PortAvailable -Port 3001)) { Stop-PortProcesses -Port 3001 }
if (-not (Test-PortAvailable -Port 3006)) { Stop-PortProcesses -Port 3006 }

# Install dependencies if needed
Write-Host "📦 Installing dependencies..." -ForegroundColor Cyan
npm install
cd server; npm install; cd ..
cd data-server; npm install; cd ..

# Start services in order
Write-Host "🌟 Starting services..." -ForegroundColor Cyan

# Start data server (port 3006)
Write-Host "📊 Starting Data Server (port 3006)..." -ForegroundColor Green
cd data-server
Start-Process -NoNewWindow -FilePath "node" -ArgumentList "server.js"
cd ..

# Wait for data server to be ready
Write-Host "⏳ Waiting for Data Server to be ready..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

# Start API server (port 3001)
Write-Host "🔧 Starting API Server (port 3001)..." -ForegroundColor Green
cd server
Start-Process -NoNewWindow -FilePath "node" -ArgumentList "index.js"
cd ..

# Wait for API server to be ready
Write-Host "⏳ Waiting for API Server to be ready..." -ForegroundColor Yellow
Start-Sleep -Seconds 3

# Start frontend (port 5000)
Write-Host "🌐 Starting Frontend (port 5000)..." -ForegroundColor Green
Start-Process -NoNewWindow -FilePath "npm" -ArgumentList "run", "dev"

Write-Host ""
Write-Host "✅ All services started successfully!" -ForegroundColor Green
Write-Host "==================================" -ForegroundColor Yellow
Write-Host "🌐 Frontend: http://localhost:5000" -ForegroundColor Cyan
Write-Host "📊 Data API: http://localhost:3006" -ForegroundColor Cyan
Write-Host "🔧 Stock API: http://localhost:3001" -ForegroundColor Cyan
Write-Host ""
Write-Host "💡 To stop all services, close this terminal window" -ForegroundColor Yellow
Write-Host ""
Write-Host "Press any key to stop all services..." -ForegroundColor Yellow
$x = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")