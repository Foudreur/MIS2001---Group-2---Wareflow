const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting Monitoring Server...');

// Check if .env file exists for the monitoring server
const fs = require('fs');
const envPath = path.join(__dirname, 'server', '.env');

if (!fs.existsSync(envPath)) {
  console.log('⚠️  No .env file found for monitoring server');
  console.log('📝 Creating default .env file...');
  
  const defaultEnv = `RESEND_API_KEY=your_resend_api_key_here
ADMIN_EMAIL=admin@company.com
MONITORING_PORT=3004`;
  
  fs.writeFileSync(envPath, defaultEnv);
  console.log('✅ Created default .env file at server/.env');
  console.log('⚠️  Please update the RESEND_API_KEY with your actual Resend API key');
}

// Start the monitoring server
const serverProcess = spawn('node', ['server/monitoring-server.js'], {
  cwd: __dirname,
  stdio: 'inherit',
  shell: true
});

serverProcess.on('error', (error) => {
  console.error('❌ Failed to start monitoring server:', error);
  
  if (error.code === 'ENOENT') {
    console.log('📦 Installing server dependencies...');
    const installProcess = spawn('npm', ['install'], {
      cwd: path.join(__dirname, 'server'),
      stdio: 'inherit',
      shell: true
    });
    
    installProcess.on('close', (code) => {
      if (code === 0) {
        console.log('✅ Dependencies installed. Restarting server...');
        spawn('node', ['server/monitoring-server.js'], {
          cwd: __dirname,
          stdio: 'inherit',
          shell: true
        });
      } else {
        console.error('❌ Failed to install dependencies');
      }
    });
  }
});

serverProcess.on('close', (code) => {
  console.log(`📊 Monitoring server exited with code ${code}`);
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Stopping monitoring server...');
  serverProcess.kill('SIGINT');
  process.exit(0);
});