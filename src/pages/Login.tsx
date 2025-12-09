import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Package, Lock, Mail, User } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isGuest, setIsGuest] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleGuestLogin = async () => {
    setIsLoading(true);
    try {
      // Use guest credentials for guest access
      const success = await login('guest@wareflow.com', 'guest123');
      if (success) {
        toast.success('Guest access granted!');
        navigate('/dashboard');
      } else {
        // Fallback: try to create guest session directly
        try {
          const guestUser = {
            id: 'guest',
            email: 'guest@wareflow.com',
            firstName: 'Guest',
            lastName: '',
            role: 'director' as const
          };
          
          // Create a custom event to trigger auth state update
          const authEvent = new CustomEvent('authUpdate', { 
            detail: { user: guestUser, isAuthenticated: true } 
          });
          window.dispatchEvent(authEvent);
          
          // Save to localStorage and ensure it's persisted
          localStorage.setItem('wareflow_user', JSON.stringify(guestUser));
          
          // Force immediate navigation and add safety timeout
          navigate('/dashboard');
          
          // Backup navigation in case the first one fails
          setTimeout(() => {
            if (window.location.pathname === '/login') {
              navigate('/dashboard', { replace: true });
            }
          }, 500);
        } catch (fallbackError) {
          toast.error('Guest access failed - please try again');
        }
      }
    } catch (error) {
      toast.error('Connection error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isGuest) {
      await handleGuestLogin();
      return;
    }
    
    setIsLoading(true);

    try {
      const success = await login(email, password);
      if (success) {
        toast.success('Login successful!');
        navigate('/dashboard');
      } else {
        toast.error('Incorrect email or password');
      }
    } catch (error) {
      toast.error('Connection error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary via-primary-dark to-secondary p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-primary/10 rounded-full">
              <Package className="h-12 w-12 text-primary" />
            </div>
          </div>
          <CardTitle className="text-3xl font-bold">Wareflow</CardTitle>
          <CardDescription>
            Inventory Management System
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="guest-mode" 
                checked={isGuest}
                onCheckedChange={(checked) => setIsGuest(checked === true)}
              />
              <Label htmlFor="guest-mode" className="text-sm font-medium">
                Guest Access (No password required)
              </Label>
            </div>
            
            {!isGuest && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="your.email@wareflow.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
              </>
            )}
            
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Logging in...' : isGuest ? 'Continue as Guest' : 'Log in'}
            </Button>
          </form>
          
          <div className="mt-6 p-4 bg-muted rounded-lg">
            <p className="text-sm font-medium mb-2">Test account:</p>
            <p className="text-xs text-muted-foreground">
              Email: gabrieldupont@wareflow.com<br />
              Password: wareflow123
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              Guest account: Check "Guest Access" to login as Guest
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
