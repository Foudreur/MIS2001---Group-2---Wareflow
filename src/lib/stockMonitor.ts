import { db } from './db';
import { toast } from '@/hooks/use-toast';

interface StockMonitorConfig {
  emailRecipient?: string;
  checkInterval: number; // in milliseconds
  autoStart: boolean;
}

interface Product {
  id: number;
  name: string;
  currentStock: number;
  threshold: number;
}

class StockMonitor {
  private intervalId: NodeJS.Timeout | null = null;
  private isRunning = false;
  private config: StockMonitorConfig = {
    checkInterval: 5 * 60 * 1000, // 5 minutes
    autoStart: false
  };
  private emailRecipient: string = '';
  private isBackgroundMode = false;

  constructor() {
    // Load saved configuration from localStorage
    this.loadConfig();
    
    // Set up visibility change listener for background mode
    if (typeof window !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange.bind(this));
    }
  }

  private loadConfig() {
    try {
      const savedEmail = localStorage.getItem('stockAlertEmail');
      if (savedEmail) {
        this.emailRecipient = savedEmail;
      }
      
      const savedAutoStart = localStorage.getItem('stockMonitorAutoStart');
      if (savedAutoStart === 'true') {
        this.config.autoStart = true;
        // Auto-start monitoring if configured
        setTimeout(() => this.startMonitoring(), 1000);
      }
    } catch (error) {
      console.warn('Failed to load stock monitor config:', error);
    }
  }

  private handleVisibilityChange() {
    if (document.hidden) {
      // Page is hidden (user switched to another tab)
      console.log('🔍 Page hidden, continuing stock monitoring in background...');
      this.isBackgroundMode = true;
    } else {
      // Page is visible again
      console.log('🔍 Page visible, stock monitoring active');
      this.isBackgroundMode = false;
    }
  }

  async startMonitoring() {
    if (this.isRunning) {
      console.log('🔄 Stock monitoring is already running');
      return;
    }

      if (!this.emailRecipient) {
        console.warn('⚠️ Email recipient not set. Monitoring will run but alerts won\'t be sent.');
      }

    this.isRunning = true;
    
    // Save auto-start preference
    localStorage.setItem('stockMonitorAutoStart', 'true');
    
    console.log('🚀 Starting stock monitoring system (background enabled)');
    
    // Perform initial check immediately
    await this.performStockCheck();
    
    // Set up interval for continuous monitoring
    this.intervalId = setInterval(async () => {
      await this.performStockCheck();
    }, this.config.checkInterval);

    // Log background mode status
    this.logMonitoringStatus();
  }

  async stopMonitoring() {
    if (!this.isRunning) {
      console.log('🛑 Stock monitoring is not running');
      return;
    }

    this.isRunning = false;
    
    // Remove auto-start preference
    localStorage.setItem('stockMonitorAutoStart', 'false');
    
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    console.log('🛑 Stock monitoring stopped');
    
    // Show toast notification only if page is visible
    if (!this.isBackgroundMode) {
      toast({
        title: "Auto monitoring stopped",
        description: "Stock monitoring has been disabled",
      });
    }
  }

  async triggerManualCheck() {
    console.log('🔍 Manual stock check triggered');
    await this.performStockCheck();
  }

  private async performStockCheck() {
    try {
      console.log(`📊 [${new Date().toLocaleTimeString()}] Performing stock check...`);
      
      const products = await db.products.toArray();
      const criticalProducts: Product[] = [];
      const outOfStockProducts: Product[] = [];

      // Analyze stock levels with NaN handling
      for (const product of products) {
        // SAFE GUARD: Handle NaN and undefined values
        const currentStock = Number(product.currentStock) || 0;
        const threshold = Number(product.threshold) || 10;
        
        if (currentStock === 0) {
          outOfStockProducts.push({...product, currentStock, threshold});
        } else if (currentStock <= threshold) {
          criticalProducts.push({...product, currentStock, threshold});
        }
      }

      // Generate alerts for critical products
      for (const product of criticalProducts) {
        await this.generateAlert(product, 'critical');
      }

      // Generate alerts for out-of-stock products
      for (const product of outOfStockProducts) {
        await this.generateAlert(product, 'out_of_stock');
      }

      // Log status
      const status = {
        timestamp: new Date().toISOString(),
        totalProducts: products.length,
        criticalAlerts: criticalProducts.length,
        outOfStockAlerts: outOfStockProducts.length,
        backgroundMode: this.isBackgroundMode
      };

      console.log('📊 Stock check completed:', status);

      // Show toast for critical alerts (only when page is visible)
      if (!this.isBackgroundMode && (criticalProducts.length > 0 || outOfStockProducts.length > 0)) {
        toast({
          title: "Stock Alert",
          description: `Found ${criticalProducts.length} critical and ${outOfStockProducts.length} out-of-stock products`,
          variant: "destructive"
        });
      }

    } catch (error) {
      console.error('❌ Error performing stock check:', error);
      
      if (!this.isBackgroundMode) {
        toast({
          title: "Stock Check Failed",
          description: "Error occurred while checking stock levels",
          variant: "destructive"
        });
      }
    }
  }

  private async generateAlert(product: Product, alertType: 'critical' | 'out_of_stock') {
    try {
      // Check if alert already exists for this product
      const existingAlert = await db.stockAlerts
        .where('productId').equals(product.id)
        .and(alert => !alert.acknowledged)
        .first();

      if (existingAlert) {
      // Update existing alert if stock level changed significantly
      // SAFE GUARD: Handle NaN and undefined values
      const currentStockDiff = Math.abs((Number(existingAlert.currentStock) || 0) - (Number(product.currentStock) || 0));
      if (currentStockDiff > 5) {
        await db.stockAlerts.update(existingAlert.id!, {
          currentStock: Number(product.currentStock) || 0,
          timestamp: new Date().toISOString()
        });
      }
        return;
      }

      // Create new alert
      await db.stockAlerts.add({
        productId: product.id,
        productName: product.name,
        currentStock: product.currentStock,
        threshold: product.threshold,
        alertType,
        acknowledged: false,
        timestamp: new Date().toISOString()
      });

      console.log(`🚨 New ${alertType} alert for ${product.name}: stock=${product.currentStock}, threshold=${product.threshold}`);

      // Send email alert if recipient is configured
      if (this.emailRecipient) {
        await this.sendEmailAlert(product, alertType);
      }

    } catch (error) {
      console.error('❌ Error generating alert:', error);
    }
  }

  private async sendEmailAlert(product: Product, alertType: string) {
    try {
      const response = await fetch('/api/send-stock-alert', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          toEmail: this.emailRecipient,
          productName: product.name,
          currentStock: product.currentStock,
          threshold: product.threshold,
          alertType
        }),
      });

      if (response.ok) {
        console.log(`📧 Email alert sent for ${product.name}`);
      } else {
        console.error('❌ Failed to send email alert');
      }
    } catch (error) {
      console.error('❌ Error sending email alert:', error);
    }
  }

  setEmailRecipient(email: string) {
    this.emailRecipient = email;
    localStorage.setItem('stockAlertEmail', email);
    console.log(`📧 Email recipient set to: ${email}`);
  }

  getMonitoringStatus() {
    return {
      isRunning: this.isRunning,
      isBackgroundMode: this.isBackgroundMode,
      emailConfigured: !!this.emailRecipient,
      nextCheck: this.intervalId ? `Every ${this.config.checkInterval / 60000} minutes` : 'Not scheduled',
      lastCheck: new Date().toLocaleString()
    };
  }

  private logMonitoringStatus() {
    const status = this.getMonitoringStatus();
    console.log('📊 Stock Monitor Status:', {
      ...status,
      backgroundCapable: true,
      persistence: 'localStorage + Service Worker (if available)'
    });
  }

  // Clean up resources
  destroy() {
    this.stopMonitoring();
    if (typeof window !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange.bind(this));
    }
  }
}

// Create singleton instance
export const stockMonitor = new StockMonitor();

// Auto-cleanup on page unload (optional)
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    // Don't stop monitoring on page unload if it's configured for background mode
    const autoStart = localStorage.getItem('stockMonitorAutoStart') === 'true';
    if (!autoStart) {
      stockMonitor.destroy();
    }
  });
}