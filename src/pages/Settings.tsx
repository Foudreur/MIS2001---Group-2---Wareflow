import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Download, Upload, Database, AlertCircle, Mail, Bell, CheckCircle } from 'lucide-react';
import { exportDatabase, importDatabase } from '@/lib/backup';
import { initializeDatabase } from '@/lib/db';
import { apiClient } from '@/utils/api-client';

export default function Settings() {
  const [importing, setImporting] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [resetPassword, setResetPassword] = useState('');
  const [monitoringEnabled, setMonitoringEnabled] = useState(false);
  const [adminEmail, setAdminEmail] = useState('admin@company.com');
  const [testEmailDialogOpen, setTestEmailDialogOpen] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [sendingTestEmail, setSendingTestEmail] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load initial state from server
  useEffect(() => {
    const loadMonitoringConfig = async () => {
      try {
        const response = await apiClient.get('/api/monitoring-status');
        if (response.ok) {
          const data = await response.json();
          setMonitoringEnabled(data.enabled);
          setAdminEmail(data.adminEmail);
        }
      } catch (error) {
        console.error('Failed to load monitoring config:', error);
        toast.warning('Could not load monitoring configuration from server');
      } finally {
        setLoading(false);
      }
    };

    loadMonitoringConfig();
  }, []);

  const handleExport = async () => {
    try {
      await exportDatabase();
      toast.success('Data exported successfully');
    } catch (error) {
      toast.error('Error during export');
      console.error(error);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      await importDatabase(file);
      toast.success('Data imported successfully');
      window.location.reload();
    } catch (error) {
      toast.error('Error during import');
      console.error(error);
    } finally {
      setImporting(false);
    }
  };

  const handleResetClick = () => {
    setResetDialogOpen(true);
  };

  const handleReinitialize = async () => {
    if (resetPassword !== 'wareflow123') {
      toast.error('Incorrect password. Please try again.');
      setResetPassword('');
      return;
    }

    if (!confirm('⚠️ Reset all data? This action is irreversible!')) {
      setResetDialogOpen(false);
      setResetPassword('');
      return;
    }

    try {
      await initializeDatabase();
      toast.success('Database reset successfully');
      setResetDialogOpen(false);
      setResetPassword('');
      window.location.reload();
    } catch (error) {
      toast.error('Error during reset');
      console.error(error);
    }
  };

  // Email monitoring functions
  const handleSendTestEmail = async () => {
    if (!testEmail) {
      toast.error('Please enter an email address');
      return;
    }

    setSendingTestEmail(true);
    try {
      const response = await apiClient.post('/api/send-monitoring-check', {
        adminEmail: testEmail
      });

      if (response.ok) {
        toast.success('Test email sent successfully!');
        setTestEmailDialogOpen(false);
        setTestEmail('');
      } else {
        const error = await response.json();
        toast.error(`Failed to send email: ${error.error}`);
      }
    } catch (error) {
      toast.error('Failed to connect to monitoring server');
      console.error('Test email error:', error);
    } finally {
      setSendingTestEmail(false);
    }
  };

  const handleEnableMonitoring = async () => {
    const newStatus = !monitoringEnabled;
    
    try {
      // Update server configuration first
      const response = await apiClient.post('/api/update-monitoring-config', { 
        enabled: newStatus, 
        adminEmail 
      });

      if (response.ok) {
        setMonitoringEnabled(newStatus);
        
        if (newStatus) {
          // Send initial monitoring check when enabling
          try {
            const checkResponse = await apiClient.post('/api/send-monitoring-check', { adminEmail });

            if (checkResponse.ok) {
              toast.success('Monitoring system activated! Check your email for confirmation.');
            } else {
              toast.warning('Monitoring enabled but could not send initial check');
            }
          } catch (error) {
            toast.warning('Monitoring enabled but initial check failed');
          }
        } else {
          toast.info('Monitoring system disabled');
        }
      } else {
        toast.error('Failed to update monitoring configuration on server');
      }
    } catch (error) {
      console.error('Error updating monitoring config:', error);
      toast.error('Failed to connect to monitoring server');
    }
  };

  const handleUpdateAdminEmail = async () => {
    if (!adminEmail) {
      toast.error('Please enter an admin email address');
      return;
    }

    try {
      const response = await apiClient.post('/api/update-monitoring-config', { adminEmail });

      if (response.ok) {
        toast.success('Admin email updated successfully');
      } else {
        toast.error('Failed to update admin email');
      }
    } catch (error) {
      toast.error('Failed to connect to monitoring server');
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">Settings</h1>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              Export Data
            </CardTitle>
            <CardDescription>
              Download a copy of all data in JSON format
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleExport} className="w-full sm:w-auto">
              <Download className="h-4 w-4 mr-2" />
              Download JSON Backup
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Import Data
            </CardTitle>
            <CardDescription>
              Restore data from a JSON file
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Input
                type="file"
                accept=".json"
                onChange={handleImport}
                disabled={importing}
              />
              {importing && <p className="text-sm text-muted-foreground">Import in progress...</p>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Email Monitoring System
            </CardTitle>
            <CardDescription>
              Configure automatic email notifications for system monitoring
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="monitoring-toggle">System Monitoring</Label>
                  <div className="text-sm text-muted-foreground">
                    Receive automatic emails when system status changes
                  </div>
                </div>
                <Switch
                  id="monitoring-toggle"
                  checked={monitoringEnabled}
                  onCheckedChange={handleEnableMonitoring}
                />
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="admin-email">Admin Email</Label>
                  <div className="flex gap-2">
                    <Input
                      id="admin-email"
                      type="email"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin@company.com"
                      className="flex-1"
                    />
                    <Button onClick={handleUpdateAdminEmail} variant="outline">
                      Update
                    </Button>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Email address to receive monitoring notifications
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Test Email System</Label>
                  <div className="flex gap-2">
                    <Button onClick={() => setTestEmailDialogOpen(true)} variant="outline" className="flex-1">
                      <Mail className="h-4 w-4 mr-2" />
                      Send Test Email
                    </Button>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Send a test email to verify the monitoring system is working
                  </div>
                </div>
              </div>

              {monitoringEnabled && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-green-800">
                    <CheckCircle className="h-4 w-4" />
                    <span className="font-medium">Monitoring Active</span>
                  </div>
                  <p className="text-sm text-green-700 mt-1">
                    System will automatically send emails for:
                    <br />• Status changes (operational/degraded/down)
                    <br />• Regular monitoring checks (every 6 hours)
                    <br />• Email address modifications
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              Danger Zone
            </CardTitle>
            <CardDescription>
              Irreversible actions - Use with caution
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleResetClick} variant="destructive">
              <Database className="h-4 w-4 mr-2" />
              Reset Database
            </Button>
          </CardContent>
        </Card>
      </div>

      <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Database Reset</DialogTitle>
            <DialogDescription>
              Enter the password to confirm you want to reset all Wareflow data. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reset-password">Password</Label>
              <Input
                id="reset-password"
                type="password"
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                placeholder="Enter password to confirm reset"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleReinitialize();
                  }
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setResetDialogOpen(false);
              setResetPassword('');
            }}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleReinitialize}>
              Reset Database
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Test Email Dialog */}
      <Dialog open={testEmailDialogOpen} onOpenChange={setTestEmailDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Test Email</DialogTitle>
            <DialogDescription>
              Send a test email to verify the monitoring system is working correctly.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="test-email">Email Address</Label>
              <Input
                id="test-email"
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="test@company.com"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSendTestEmail();
                  }
                }}
              />
              <div className="text-sm text-muted-foreground">
                This email will receive a confirmation that the monitoring system is active.
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setTestEmailDialogOpen(false);
              setTestEmail('');
            }}>
              Cancel
            </Button>
            <Button onClick={handleSendTestEmail} disabled={sendingTestEmail || !testEmail}>
              {sendingTestEmail ? 'Sending...' : (
                <>
                  <Mail className="h-4 w-4 mr-2" />
                  Send Test Email
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Test Email Dialog */}
      <Dialog open={testEmailDialogOpen} onOpenChange={setTestEmailDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Test Email</DialogTitle>
            <DialogDescription>
              Send a test email to verify the monitoring system is working correctly.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="test-email">Email Address</Label>
              <Input
                id="test-email"
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="test@company.com"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSendTestEmail();
                  }
                }}
              />
              <div className="text-sm text-muted-foreground">
                This email will receive a confirmation that the monitoring system is active.
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setTestEmailDialogOpen(false);
              setTestEmail('');
            }}>
              Cancel
            </Button>
            <Button onClick={handleSendTestEmail} disabled={sendingTestEmail || !testEmail}>
              {sendingTestEmail ? 'Sending...' : (
                <>
                  <Mail className="h-4 w-4 mr-2" />
                  Send Test Email
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
