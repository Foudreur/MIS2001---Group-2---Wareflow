# MIS 2 Application - Unified Startup Guide

## 🚀 Overview

This project now has a unified startup system that manages all services (frontend, data server, API server) with proper port management, race condition handling, and CORS configuration.

## 📋 Service Architecture

| Service | Port | Description |
|---------|------|-------------|
| Frontend (React) | 5000 | Main application interface |
| Data Server | 3006 | Centralized database and real-time sync |
| Stock API Server | 3001 | Email alerts and stock monitoring |

## 🛠️ Startup Methods

### Method 1: Using NPM Script (Recommended)

```bash
# Install all dependencies (one-time setup)
npm run install:all

# Start all services with proper ordering
npm run start:all
```

This method uses `concurrently` and `wait-on` to ensure services start in the correct order and the frontend waits for the data server to be ready.

### Method 2: Using PowerShell Script (Windows)

```powershell
# Run in PowerShell
.\start.ps1
```

### Method 3: Using Bash Script (Linux/macOS/WSL)

```bash
# Make script executable
chmod +x start.sh

# Run the script
./start.sh
```

## 🔧 Configuration Details

### Port Management
- Fixed ports to avoid conflicts
- Frontend: 5000 (stricter configuration to prevent port hopping)
- Data Server: 3006 (main API endpoint)
- Stock API: 3001 (email alerts)

### CORS Configuration
- All servers are configured to accept requests from frontend on port 5000
- Socket.io real-time communication enabled
- Proxy configured in Vite for seamless API communication

### Race Condition Handling
- Frontend waits for data server to be ready before starting
- Health check endpoints ensure services are responsive
- Automatic dependency installation

## 🌐 Access Points

After successful startup, access the application at:

- **Frontend**: http://localhost:5000
- **Data API**: http://localhost:3006
- **Stock API**: http://localhost:3001

## 🔍 Troubleshooting

### Port Conflicts
If you encounter port conflicts:

```bash
# Check what's using the ports
netstat -ano | findstr :5000
netstat -ano | findstr :3001
netstat -ano | findstr :3006

# Kill processes if needed
taskkill /F /PID <process_id>
```

### Dependency Issues
```bash
# Clean install all dependencies
npm run install:all

# Or manually
npm install
cd server && npm install && cd ..
cd data-server && npm install && cd ..
```

### Service Not Starting
1. Check that Node.js is installed: `node --version`
2. Verify all dependencies are installed
3. Check firewall settings for port access
4. Look for error messages in the console

## 📊 Service Health Checks

Each service has a health check endpoint:

- Data Server: `GET http://localhost:3006/api/health`
- Stock API: `GET http://localhost:3001/api/health`

## 🎯 Features Enabled

With this unified startup system:

✅ **Automatic Dependency Management** - All dependencies installed automatically  
✅ **Port Conflict Resolution** - Automatic cleanup of occupied ports  
✅ **Service Ordering** - Backend starts before frontend  
✅ **CORS Configuration** - Proper cross-origin communication  
✅ **Real-time Communication** - Socket.io enabled for live updates  
✅ **Health Monitoring** - Service health checks  
✅ **Network Access** - Accessible from other devices on network  

## 🚨 Important Notes

- The frontend proxy is configured to route `/api` requests to the data server (port 3006)
- Stock alerts and email functionality require a valid Resend API key in the server/.env file
- Database is automatically initialized with sample data
- All services run on localhost but are accessible from the network

## 🔄 Development Workflow

For development, you can also start services individually:

```bash
# Start data server only
cd data-server && npm start

# Start API server only  
cd server && npm start

# Start frontend only
npm run dev
```

This unified startup system ensures consistent, reliable application startup with minimal configuration required.