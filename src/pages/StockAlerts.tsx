import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertTriangle, CheckCircle, Mail, Package, Save, Play, Square } from 'lucide-react';
import { useStockAlerts, useProducts } from '@/hooks/useDatabase';
import { db } from '@/lib/db';
import { stockMonitor } from '@/lib/stockMonitor';
import { toast } from '@/hooks/use-toast';
import { apiClient } from '@/utils/api-client';

export default function StockAlerts() {
  const [showAcknowledged, setShowAcknowledged] = useState(false);
  const [email, setEmail] = useState(localStorage.getItem('stockAlertEmail') || '');
  const [autoMonitoring, setAutoMonitoring] = useState(false);
  const alerts = useStockAlerts(showAcknowledged);
  const products = useProducts();

  useEffect(() => {
    // Configure stock monitor with saved email
    if (email) {
      stockMonitor.setEmailRecipient(email);
    }
  }, [email]);

  useEffect(() => {
    // Initialize monitoring status based on localStorage
    const autoStart = localStorage.getItem('stockMonitorAutoStart') === 'true';
    if (autoStart) {
      setAutoMonitoring(true);
      console.log('🔍 Stock monitoring auto-started from localStorage');
    }
  }, []);

  const acknowledgeAlert = async (alertId: number) => {
    await db.stockAlerts.update(alertId, { acknowledged: true });
    toast({
      title: "Alert acknowledged",
      description: "The stock alert has been marked as acknowledged",
    });
  };

  const sendEmailAlert = async (alertId: number) => {
    if (!email) {
      toast({
        title: "Email required",
        description: "Please set your email address first",
        variant: "destructive"
      });
      return;
    }

    const alert = alerts.find(a => a.id === alertId);
    if (!alert) return;

    const product = products.find(p => p.id === alert.productId);
    if (!product) return;

    try {
      const response = await apiClient.post('/api/send-stock-alert', {
        toEmail: email,
        productName: product.name,
        currentStock: alert.currentStock,
        threshold: alert.threshold,
        alertType: alert.alertType
      });

      const result = await response.json();

      if (response.ok) {
        toast({
          title: "Email sent successfully",
          description: `Stock alert sent to ${email}`,
        });
      } else {
        toast({
          title: "Failed to send email",
          description: result.error || "An error occurred",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error sending email:', error);
      toast({
        title: "Connection error",
        description: "Could not connect to email server. Make sure the server is running.",
        variant: "destructive"
      });
    }
  };

  const saveEmail = () => {
    localStorage.setItem('stockAlertEmail', email);
    stockMonitor.setEmailRecipient(email);
    toast({
      title: "Email saved",
      description: "Your email address has been saved for stock alerts",
    });
  };

  const toggleAutoMonitoring = async () => {
    if (!email) {
      toast({
        title: "Email required",
        description: "Please set your email address first",
        variant: "destructive"
      });
      return;
    }

    if (autoMonitoring) {
      stockMonitor.stopMonitoring();
      setAutoMonitoring(false);
      toast({
        title: "Auto monitoring stopped",
        description: "Automatic stock monitoring has been disabled",
      });
    } else {
      stockMonitor.startMonitoring();
      setAutoMonitoring(true);
      toast({
        title: "Auto monitoring started",
        description: "System will automatically check stock levels every 5 minutes",
      });
    }
  };

  const getAlertBadge = (alertType: string) => {
    switch (alertType) {
      case 'critical':
        return <Badge variant="destructive">Critical</Badge>;
      case 'out_of_stock':
        return <Badge variant="destructive">Out of Stock</Badge>;
      case 'unusual_depletion':
        return <Badge variant="secondary">Unusual Depletion</Badge>;
      default:
        return <Badge>Alert</Badge>;
    }
  };

  const getAlertIcon = (alertType: string) => {
    if (alertType === 'out_of_stock' || alertType === 'critical') {
      return <AlertTriangle className="h-5 w-5 text-destructive" />;
    }
    return <Package className="h-5 w-5 text-warning" />;
  };

  if (!alerts || !products) {
    return (
      <div className="p-8">
        <div className="text-center text-muted-foreground">Loading alerts...</div>
      </div>
    );
  }

  const alertsWithProducts = alerts.map(alert => ({
    ...alert,
    product: products.find(p => p.id === alert.productId),
    productName: products.find(p => p.id === alert.productId)?.name || 'Unknown Product'
  }));

  return (
    <div className="container mx-auto p-4 md:p-8 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold mb-2">Stock Alerts</h1>
          <p className="text-muted-foreground">
            Monitor and manage critical stock level notifications
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => setShowAcknowledged(!showAcknowledged)}
        >
          {showAcknowledged ? 'Show Active' : 'Show Acknowledged'}
        </Button>
      </div>

      {/* Email Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Email Alert Configuration</CardTitle>
          <CardDescription>
            Set your email address and configure automatic stock monitoring
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="your.email@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="flex items-end">
              <Button onClick={saveEmail} className="w-full">
                <Save className="h-4 w-4 mr-2" />
                Save Email
              </Button>
            </div>
          </div>
          
          {email && (
            <div className="flex items-center justify-between p-4 bg-green-50 border border-green-200 rounded-lg">
              <div>
                <p className="font-medium text-green-800">✅ Email configured</p>
                <p className="text-sm text-green-600">Alerts will be sent to: <strong>{email}</strong></p>
              </div>
              <div className="flex items-center space-x-3">
                <Label htmlFor="auto-monitoring" className="text-sm">
                  Auto Monitoring
                </Label>
                <Switch
                  id="auto-monitoring"
                  checked={autoMonitoring}
                  onCheckedChange={toggleAutoMonitoring}
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => stockMonitor.triggerManualCheck()}
                >
                  {autoMonitoring ? <Square className="h-4 w-4 mr-1" /> : <Play className="h-4 w-4 mr-1" />}
                  Check Now
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {alerts.filter(a => !a.acknowledged).length}
            </div>
            <p className="text-xs text-muted-foreground">Require attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Critical</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {alerts.filter(a => !a.acknowledged && (a.alertType === 'critical' || a.alertType === 'out_of_stock')).length}
            </div>
            <p className="text-xs text-muted-foreground">Urgent restocking needed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resolved</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {alerts.filter(a => a.acknowledged).length}
            </div>
            <p className="text-xs text-muted-foreground">Acknowledged alerts</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Auto Monitoring</CardTitle>
            {autoMonitoring ? (
              <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
            ) : (
              <div className="h-2 w-2 rounded-full bg-gray-300" />
            )}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {autoMonitoring ? "ON" : "OFF"}
            </div>
            <p className="text-xs text-muted-foreground">
              {autoMonitoring ? "Checking every 5min" : "Manual mode"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts Table */}
      <Card>
        <CardHeader>
          <CardTitle>Alert Details</CardTitle>
          <CardDescription>
            {showAcknowledged ? 'Acknowledged alerts' : 'Active stock alerts requiring attention'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {alertsWithProducts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No {showAcknowledged ? 'acknowledged' : 'active'} alerts</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Alert Type</TableHead>
                  <TableHead>Current Stock</TableHead>
                  <TableHead>Threshold</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alertsWithProducts.map((alert) => (
                  <TableRow key={alert.id}>
                    <TableCell>
                      {getAlertIcon(alert.alertType)}
                    </TableCell>
                    <TableCell className="font-medium">
                      {alert.productName}
                    </TableCell>
                    <TableCell>
                      {getAlertBadge(alert.alertType)}
                    </TableCell>
                    <TableCell>
                      <span className={alert.currentStock === 0 ? 'text-destructive font-bold' : ''}>
                        {alert.currentStock}
                      </span>
                    </TableCell>
                    <TableCell>{alert.threshold}</TableCell>
                    <TableCell>
                      {new Date(alert.timestamp).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {!alert.acknowledged && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => sendEmailAlert(alert.id!)}
                            >
                              <Mail className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => acknowledgeAlert(alert.id!)}
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Email Alert Info */}
      <Card>
        <CardHeader>
          <CardTitle>Stock Alert System with Resend</CardTitle>
          <CardDescription>
            Automatic email notifications powered by Resend API
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <h4 className="font-semibold mb-2">🚨 How It Works</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Set your email address to receive alerts</li>
                <li>• Enable auto-monitoring for continuous checks</li>
                <li>• System monitors stock levels every 5 minutes</li>
                <li>• Automatic alerts for critical stock situations</li>
                <li>• Manual alert sending for specific products</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">📧 Alert Types</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• <Badge variant="destructive">Out of Stock</Badge> - Product completely depleted</li>
                <li>• <Badge variant="destructive">Critical</Badge> - Stock below threshold</li>
                <li>• <Badge variant="secondary">Unusual Depletion</Badge> - Rapid stock decrease</li>
              </ul>
            </div>
          </div>
          
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-semibold text-blue-800 mb-2">🔧 Server Setup Required</h4>
            <p className="text-sm text-blue-700">
              To send emails, you need to start the backend server. Run these commands in separate terminals:
            </p>
            <div className="mt-2 bg-black text-green-400 p-3 rounded font-mono text-sm">
              <div>cd server</div>
              <div>npm install</div>
              <div>npm start</div>
            </div>
            <p className="text-xs text-blue-600 mt-2">
              The server will use your Resend API key: re_Lf55oENd_PJjpvhRV3qN2Xtvy9tu8Sbni
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}