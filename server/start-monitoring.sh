#!/bin/bash

echo "🚀 Starting FlowForge Monitoring System..."

# Check if .env file exists
if [ ! -f .env ]; then
    echo "❌ ERROR: .env file not found!"
    echo "Please create a .env file with the following content:"
    echo "RESEND_API_KEY=your_resend_api_key_here"
    echo "ADMIN_EMAIL=admin@company.com"
    echo "MONITORING_PORT=3004"
    exit 1
fi

# Install dependencies if needed
if [ ! -d node_modules ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

echo "✅ Dependencies ready"
echo "🔍 Starting monitoring server on port 3004..."

# Start the monitoring server
node monitoring-server.js