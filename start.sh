#!/bin/bash

# MIS 2 Application Unified Startup Script
# This script starts all services in the correct order with proper port management

echo "🚀 Starting MIS 2 Application..."
echo "=================================="

# Function to check if port is available
check_port() {
    local port=$1
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null; then
        echo "❌ Port $port is already in use. Please stop any services using this port."
        return 1
    else
        echo "✅ Port $port is available"
        return 0
    fi
}

# Function to kill processes on specific ports
kill_port() {
    local port=$1
    echo "🛑 Killing processes on port $port..."
    pkill -f ".*:$port" || true
    sleep 2
}

# Check and clean ports
echo "🔍 Checking port availability..."
check_port 5000 || kill_port 5000
check_port 3001 || kill_port 3001
check_port 3006 || kill_port 3006

# Install dependencies if needed
echo "📦 Installing dependencies..."
npm install
cd server && npm install && cd ..
cd data-server && npm install && cd ..

# Start services in order
echo "🌟 Starting services..."

# Start data server (port 3006)
echo "📊 Starting Data Server (port 3006)..."
cd data-server
node server.js &
DATA_PID=$!
cd ..

# Wait for data server to be ready
echo "⏳ Waiting for Data Server to be ready..."
sleep 5

# Start API server (port 3001)
echo "🔧 Starting API Server (port 3001)..."
cd server
node index.js &
API_PID=$!
cd ..

# Wait for API server to be ready
echo "⏳ Waiting for API Server to be ready..."
sleep 3

# Start frontend (port 5000)
echo "🌐 Starting Frontend (port 5000)..."
npm run dev &
FRONTEND_PID=$!

# Store PIDs for cleanup
echo $DATA_PID > .data.pid
echo $API_PID > .api.pid
echo $FRONTEND_PID > .frontend.pid

echo ""
echo "✅ All services started successfully!"
echo "=================================="
echo "🌐 Frontend: http://localhost:5000"
echo "📊 Data API: http://localhost:3006"
echo "🔧 Stock API: http://localhost:3001"
echo ""
echo "💡 To stop all services: ./stop.sh"
echo ""

# Wait for user interrupt
echo "Press Ctrl+C to stop all services..."
trap 'echo ""; echo "🛑 Stopping all services..."; kill $DATA_PID $API_PID $FRONTEND_PID; rm -f .*.pid; echo "✅ Services stopped."; exit 0' INT

# Keep script running
wait