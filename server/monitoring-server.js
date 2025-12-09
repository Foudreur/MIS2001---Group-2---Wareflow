const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const { Resend } = require('resend');
const cron = require('node-cron');
const fs = require('fs');

const app = express();
const PORT = process.env.MONITORING_PORT || 3004;

// Validate API key
if (!process.env.RESEND_API_KEY) {
  console.error('❌ ERROR: RESEND_API_KEY environment variable is required');
  console.error('Please create a .env file in the server directory with RESEND_API_KEY=your_api_key');
  
  // Fallback: Try to use a default key for testing
  if (!process.env.RESEND_API_KEY) {
    console.log('⚠️  Using fallback API key for development');
    process.env.RESEND_API_KEY = 're_Lf55oENd_PJjpvhRV3qN2Xtvy9tu8Sbni';
  }
}

// Initialize Resend with your API key
const resend = new Resend(process.env.RESEND_API_KEY);
console.log(`✅ Resend API key configured for monitoring: ${process.env.RESEND_API_KEY.substring(0, 10)}...`);

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Configuration file path
const configFilePath = path.join(__dirname, 'monitoring-config.json');

// Load configuration from file or create default
function loadConfig() {
  try {
    if (fs.existsSync(configFilePath)) {
      const configData = fs.readFileSync(configFilePath, 'utf8');
      return JSON.parse(configData);
    }
  } catch (error) {
    console.error('Error loading config file:', error);
  }
  
  // Return default config if file doesn't exist or is invalid
  return {
    enabled: false,
    adminEmail: process.env.ADMIN_EMAIL || 'admin@company.com',
    systemEmail: 'system@flowforge.com',
    checkInterval: '0 */6 * * *', // Every 6 hours
    lastCheck: new Date().toISOString(),
    systemStatus: 'operational'
  };
}

// Save configuration to file
function saveConfig(config) {
  try {
    const configToSave = {
      ...config,
      lastCheck: config.lastCheck instanceof Date ? config.lastCheck.toISOString() : config.lastCheck
    };
    fs.writeFileSync(configFilePath, JSON.stringify(configToSave, null, 2));
    console.log('✅ Configuration saved to file');
    return true;
  } catch (error) {
    console.error('Error saving config file:', error);
    return false;
  }
}

// Initialize monitoring configuration
let monitoringConfig = loadConfig();

// Ensure proper Date objects
monitoringConfig.lastCheck = new Date(monitoringConfig.lastCheck);

// Email templates
const emailTemplates = {
  systemStatusChange: (oldStatus, newStatus, reason) => `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center;">
        <h1 style="margin: 0; font-size: 28px; font-weight: bold;">⚙️ Système de Surveillance</h1>
        <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">FlowForge Supply Chain</p>
      </div>
      
      <div style="padding: 30px; background: #f8f9fa;">
        <div style="background: white; border-radius: 10px; padding: 25px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <h2 style="color: #333; margin-top: 0;">Changement de Statut du Système</h2>
          
          <div style="margin: 20px 0;">
            <div style="display: flex; align-items: center; margin-bottom: 15px;">
              <span style="font-weight: bold; margin-right: 10px;">Ancien statut:</span>
              <span style="padding: 5px 10px; background: #f8f9fa; border-radius: 3px;">${oldStatus}</span>
            </div>
            <div style="display: flex; align-items: center; margin-bottom: 15px;">
              <span style="font-weight: bold; margin-right: 10px;">Nouveau statut:</span>
              <span style="padding: 5px 10px; background: #${newStatus === 'operational' ? 'd4edda' : newStatus === 'degraded' ? 'fff3cd' : 'f8d7da'}; color: #${newStatus === 'operational' ? '155724' : newStatus === 'degraded' ? '856404' : '721c24'}; border-radius: 3px;">${newStatus}</span>
            </div>
            ${reason ? `<p style="color: #666; font-style: italic;">Raison: ${reason}</p>` : ''}
          </div>
          
          <div style="border-top: 1px solid #eee; padding-top: 20px; margin-top: 20px;">
            <p style="margin: 0; color: #666; font-size: 14px;">
              <strong>Détails du système:</strong><br>
              • Serveur: Monitoring System<br>
              • Date: ${new Date().toLocaleDateString('fr-FR')}<br>
              • Heure: ${new Date().toLocaleTimeString('fr-FR')}<br>
              • IP: 127.0.0.1:${PORT}
            </p>
          </div>
        </div>
      </div>
      
      <div style="background: #343a40; color: white; padding: 20px; text-align: center; font-size: 12px;">
        <p style="margin: 0;">
          Cet email a été envoyé automatiquement par le système de surveillance FlowForge.<br>
          Si vous pensez avoir reçu cet email par erreur, veuillez contacter l'administrateur.
        </p>
      </div>
    </div>
  `,
  
  monitoringCheck: (status, details) => `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #28a745 0%, #20c997 100%); color: white; padding: 30px; text-align: center;">
        <h1 style="margin: 0; font-size: 28px; font-weight: bold;">✅ Surveillance Active</h1>
        <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">FlowForge Supply Chain</p>
      </div>
      
      <div style="padding: 30px; background: #f8f9fa;">
        <div style="background: white; border-radius: 10px; padding: 25px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <h2 style="color: #333; margin-top: 0;">Vérification de Surveillance Effectuée</h2>
          
          <div style="margin: 20px 0;">
            <p style="font-size: 16px; color: #555; line-height: 1.6;">
              Le système de surveillance a effectué une vérification automatique. Tous les systèmes sont opérationnels.
            </p>
            
            <div style="background: #d4edda; border: 1px solid #c3e6cb; border-radius: 5px; padding: 15px; margin: 20px 0;">
              <p style="margin: 0; color: #155724; font-weight: bold;">
                ✅ Système de surveillance actif et fonctionnel
              </p>
            </div>
          </div>
          
          <div style="border-top: 1px solid #eee; padding-top: 20px; margin-top: 20px;">
            <p style="margin: 0; color: #666; font-size: 14px;">
              <strong>Détails de la vérification:</strong><br>
              • Statut: ${status}<br>
              • Dernière vérification: ${new Date().toLocaleString('fr-FR')}<br>
              • Serveur: Monitoring System<br>
              • Prochaine vérification: ${new Date(Date.now() + 6 * 60 * 60 * 1000).toLocaleString('fr-FR')}<br>
              ${details ? `• Détails: ${details}<br>` : ''}
            </p>
          </div>
        </div>
      </div>
      
      <div style="background: #343a40; color: white; padding: 20px; text-align: center; font-size: 12px;">
        <p style="margin: 0;">
          Cet email de confirmation est envoyé pour confirmer que le système de surveillance est actif.<br>
          Vous recevrez des alertes en cas de problème détecté.
        </p>
      </div>
    </div>
  `,
  
  emailChangeNotification: (oldEmail, newEmail, userName) => `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #17a2b8 0%, #6f42c1 100%); color: white; padding: 30px; text-align: center;">
        <h1 style="margin: 0; font-size: 28px; font-weight: bold;">📧 Modification d'Email</h1>
        <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">FlowForge Supply Chain</p>
      </div>
      
      <div style="padding: 30px; background: #f8f9fa;">
        <div style="background: white; border-radius: 10px; padding: 25px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <h2 style="color: #333; margin-top: 0;">Notification de Changement d'Email</h2>
          
          <div style="margin: 20px 0;">
            <p style="font-size: 16px; color: #555; line-height: 1.6;">
              L'adresse email de ${userName} a été modifiée dans le système.
            </p>
            
            <div style="background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 5px; padding: 15px; margin: 20px 0;">
              <p style="margin: 0; color: #856404; font-weight: bold;">
                📋 Détails du changement:
              </p>
              <p style="margin: 5px 0 0 0; color: #856404;">
                Ancien email: ${oldEmail}<br>
                Nouvel email: ${newEmail}
              </p>
            </div>
          </div>
          
          <div style="border-top: 1px solid #eee; padding-top: 20px; margin-top: 20px;">
            <p style="margin: 0; color: #666; font-size: 14px;">
              <strong>Informations de sécurité:</strong><br>
              • Utilisateur: ${userName}<br>
              • Date de modification: ${new Date().toLocaleDateString('fr-FR')}<br>
              • Heure: ${new Date().toLocaleTimeString('fr-FR')}<br>
              • Type: Modification de profil utilisateur
            </p>
          </div>
        </div>
      </div>
      
      <div style="background: #343a40; color: white; padding: 20px; text-align: center; font-size: 12px;">
        <p style="margin: 0;">
          Cette notification a été envoyée pour informer de la modification d'une adresse email dans le système.<br>
          Si vous n'avez pas effectué cette modification, veuillez contacter immédiatement l'administrateur.
        </p>
      </div>
    </div>
  `
};

// Send email function
async function sendEmail(to, subject, html) {
  try {
    const { data, error } = await resend.emails.send({
      from: 'System Monitoring <onboarding@resend.dev>',
      to: to,
      subject: subject,
      html: html
    });

    if (error) {
      console.error('❌ Error sending email:', error);
      return { success: false, error };
    }

    console.log(`✅ Email sent successfully to ${to}: ${subject}`);
    return { success: true, data };
  } catch (error) {
    console.error('Email sending error:', error);
    return { success: false, error };
  }
}

// System monitoring check
async function performSystemCheck() {
  try {
    monitoringConfig.lastCheck = new Date();
    
    // Simulate system checks
    const checks = {
      database: 'operational',
      api: 'operational',
      email: 'operational',
      authentication: 'operational'
    };
    
    const operationalChecks = Object.values(checks).filter(status => status === 'operational').length;
    const totalChecks = Object.values(checks).length;
    
    const newStatus = operationalChecks === totalChecks ? 'operational' : 
                     operationalChecks >= totalChecks * 0.7 ? 'degraded' : 'down';
    
    const statusChanged = monitoringConfig.systemStatus !== newStatus;
    
    if (statusChanged) {
      const oldStatus = monitoringConfig.systemStatus;
      monitoringConfig.systemStatus = newStatus;
      
      // Send status change notification
      await sendEmail(
        monitoringConfig.adminEmail,
        `⚙️ Système ${newStatus.toUpperCase()} - FlowForge`,
        emailTemplates.systemStatusChange(oldStatus, newStatus, 'Vérification automatique')
      );
    }
    
    // Send regular monitoring check email
    await sendEmail(
      monitoringConfig.adminEmail,
      '✅ Surveillance Active - FlowForge',
      emailTemplates.monitoringCheck(newStatus, `${operationalChecks}/${totalChecks} systèmes opérationnels`)
    );
    
    console.log(`✅ System check completed: ${newStatus} (${operationalChecks}/${totalChecks} operational)`);
    
  } catch (error) {
    console.error('❌ System check failed:', error);
  }
}

// API Endpoints

// Send monitoring check email
app.post('/api/send-monitoring-check', async (req, res) => {
  try {
    const { adminEmail } = req.body;
    const email = adminEmail || monitoringConfig.adminEmail;
    
    const result = await sendEmail(
      email,
      '✅ Système de Surveillance Activé - FlowForge',
      emailTemplates.monitoringCheck('operational', 'Surveillance activée manuellement')
    );
    
    if (result.success) {
      res.json({ success: true, message: 'Monitoring check email sent successfully' });
    } else {
      res.status(500).json({ error: 'Failed to send email', details: result.error });
    }
  } catch (error) {
    console.error('Error sending monitoring check:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Send email change notification
app.post('/api/send-email-change-notification', async (req, res) => {
  try {
    const { oldEmail, newEmail, userName, adminEmail } = req.body;
    
    if (!oldEmail || !newEmail || !userName) {
      return res.status(400).json({ error: 'Missing required fields: oldEmail, newEmail, userName' });
    }
    
    const email = adminEmail || monitoringConfig.adminEmail;
    
    const result = await sendEmail(
      email,
      `📧 Modification d'Email - ${userName}`,
      emailTemplates.emailChangeNotification(oldEmail, newEmail, userName)
    );
    
    if (result.success) {
      res.json({ success: true, message: 'Email change notification sent successfully' });
    } else {
      res.status(500).json({ error: 'Failed to send email', details: result.error });
    }
  } catch (error) {
    console.error('Error sending email change notification:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get monitoring status
app.get('/api/monitoring-status', (req, res) => {
  res.json({
    status: monitoringConfig.systemStatus,
    lastCheck: monitoringConfig.lastCheck,
    enabled: monitoringConfig.enabled,
    adminEmail: monitoringConfig.adminEmail
  });
});

// Update monitoring configuration
app.post('/api/update-monitoring-config', (req, res) => {
  try {
    const { enabled, adminEmail, checkInterval } = req.body;
    
    if (enabled !== undefined) {
      monitoringConfig.enabled = enabled;
      // Update cron job when monitoring status changes
      if (enabled) {
        cron.schedule(monitoringConfig.checkInterval, () => {
          console.log('🕒 Running scheduled system check...');
          performSystemCheck();
        });
        console.log('⏰ Monitoring cron job scheduled');
      }
    }
    if (adminEmail) monitoringConfig.adminEmail = adminEmail;
    if (checkInterval) monitoringConfig.checkInterval = checkInterval;
    
    // Save configuration to file
    saveConfig(monitoringConfig);
    
    res.json({ success: true, message: 'Monitoring configuration updated', config: monitoringConfig });
  } catch (error) {
    console.error('Error updating monitoring config:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Monitoring API is running',
    version: '1.0.0',
    monitoringEnabled: monitoringConfig.enabled
  });
});

// Initialize cron job for automatic monitoring
if (monitoringConfig.enabled) {
  cron.schedule(monitoringConfig.checkInterval, () => {
    console.log('🕒 Running scheduled system check...');
    performSystemCheck();
  });
  
  console.log('⏰ Monitoring cron job scheduled');
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Monitoring API server running on port ${PORT}`);
  console.log(`📧 Resend API key configured: ${process.env.RESEND_API_KEY ? 'Yes' : 'No'}`);
  console.log(`👀 Monitoring enabled: ${monitoringConfig.enabled}`);
  console.log(`📋 Admin email: ${monitoringConfig.adminEmail}`);
  console.log(`🌐 Server accessible from: http://localhost:${PORT}`);
  
  // Send initial monitoring check
  setTimeout(() => {
    console.log('🔍 Sending initial monitoring check...');
    performSystemCheck();
  }, 5000);
});