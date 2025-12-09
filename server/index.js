require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Resend } = require('resend');

const app = express();
const PORT = process.env.PORT || 3001; // Fixed port for API server

// Validate API key
if (!process.env.RESEND_API_KEY) {
  console.error('❌ ERROR: RESEND_API_KEY environment variable is required');
  console.error('Please create a .env file in the server directory with RESEND_API_KEY=your_api_key');
  process.exit(1);
}

// Initialize Resend with your API key
const resend = new Resend(process.env.RESEND_API_KEY);
console.log(`✅ Resend API key configured: ${process.env.RESEND_API_KEY.substring(0, 10)}...`);

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Email sending endpoint
app.post('/api/send-stock-alert', async (req, res) => {
  try {
    const { toEmail, productName, currentStock, threshold, alertType } = req.body;

    if (!toEmail || !productName) {
      return res.status(400).json({ error: 'Email and product name are required' });
    }

    // Determine alert message based on alert type
    let subject = 'Stock Alert';
    let message = '';

    switch (alertType) {
      case 'out_of_stock':
        subject = '🔴 STOCK ÉPUISÉ - Action Requise';
        message = `Le produit "${productName}" est complètement épuisé. Il n'y a plus de stock disponible.`;
        break;
      case 'critical':
        subject = '🟡 STOCK CRITIQUE - Réapprovisionnement Urgent';
        message = `Le stock du produit "${productName}" est très bas (${currentStock} unités). Le seuil critique est de ${threshold} unités.`;
        break;
      case 'unusual_depletion':
        subject = '⚠️ DÉPLÉTION INHABITUELLE Détectée';
        message = `Une déplétion inhabituelle du stock a été détectée pour le produit "${productName}". Stock actuel: ${currentStock} unités.`;
        break;
      default:
        subject = 'Stock Alert';
        message = `Alerte de stock pour le produit "${productName}". Stock actuel: ${currentStock} unités.`;
    }

    // Send email via Resend - using verified domain for production
    const { data, error } = await resend.emails.send({
      from: 'Stock Alert <onboarding@resend.dev>',
      to: toEmail,
      subject: subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center;">
            <h1 style="margin: 0; font-size: 28px; font-weight: bold;">🚨 Alerte Stock</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">FlowForge Supply Chain</p>
          </div>
          
          <div style="padding: 30px; background: #f8f9fa;">
            <div style="background: white; border-radius: 10px; padding: 25px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
              <h2 style="color: #333; margin-top: 0;">${subject.replace('🔴 ', '').replace('🟡 ', '').replace('⚠️ ', '')}</h2>
              
              <div style="margin: 20px 0;">
                <p style="font-size: 16px; color: #555; line-height: 1.6;">
                  ${message}
                </p>
                
                <div style="background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 5px; padding: 15px; margin: 20px 0;">
                  <p style="margin: 0; color: #856404; font-weight: bold;">
                    📦 Veuillez réapprovisionner rapidement !
                  </p>
                </div>
              </div>
              
              <div style="border-top: 1px solid #eee; padding-top: 20px; margin-top: 20px;">
                <p style="margin: 0; color: #666; font-size: 14px;">
                  <strong>Détails de l'alerte:</strong><br>
                  • Produit: ${productName}<br>
                  • Stock actuel: ${currentStock} unités<br>
                  ${threshold ? `• Seuil d'alerte: ${threshold} unités<br>` : ''}
                  • Type d'alerte: ${alertType === 'out_of_stock' ? 'Stock Épuisé' : alertType === 'critical' ? 'Stock Critique' : 'Déplétion Inhabituelle'}<br>
                  • Date: ${new Date().toLocaleDateString('fr-FR')}
                </p>
              </div>
            </div>
          </div>
          
          <div style="background: #343a40; color: white; padding: 20px; text-align: center; font-size: 12px;">
            <p style="margin: 0;">
              Cet email a été envoyé automatiquement par le système d'alerte FlowForge.<br>
              Si vous pensez avoir reçu cet email par erreur, veuillez contacter l'administrateur.
            </p>
          </div>
        </div>
      `,
    });

    if (error) {
      console.error('❌ Error sending email:', error);
      return res.status(500).json({ error: 'Failed to send email', details: error });
    }

    console.log(`✅ Email sent successfully to ${toEmail} for product: ${productName}`);
    console.log(`📧 Email details: ${subject} - Stock: ${currentStock}, Threshold: ${threshold}`);
    res.json({ success: true, message: 'Email sent successfully', data });

  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Stock Alert API is running' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Stock Alert API server running on port ${PORT}`);
  console.log(`📧 Resend API key configured: ${process.env.RESEND_API_KEY ? 'Yes' : 'Using provided key'}`);
  console.log(`🌐 Server accessible from: http://localhost:${PORT} and http://26.26.26.1:${PORT}`);
});