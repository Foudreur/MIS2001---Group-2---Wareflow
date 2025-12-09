import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard,
  Package,
  MapPin,
  Users,
  TrendingUp,
  Truck,
  LogOut,
  Menu,
  ShoppingCart,
  Settings,
  Calendar,
  QrCode,
} from 'lucide-react';
import { useState, useCallback, useMemo, useEffect } from 'react';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface NavItem {
  path: string;
  label: string;
  icon: React.ComponentType<any>;
  roles: string[];
}

const WareflowLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lastNavigationPath, setLastNavigationPath] = useState<string>('');

  // Memoized navigation items to prevent unnecessary re-renders
  const navItems: NavItem[] = useMemo(() => [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['director', 'manager', 'employee', 'delivery', 'cashier', 'sales', 'support'] },
    { path: '/cashier', label: 'Cashier', icon: ShoppingCart, roles: ['director', 'manager', 'cashier'] },
    { path: '/inventory', label: 'Inventory', icon: Package, roles: ['director', 'manager', 'employee', 'sales'] },
    { path: '/scan', label: 'QR Scanner', icon: QrCode, roles: ['director', 'manager', 'employee', 'sales'] },
    { path: '/store-layout', label: 'Store Layout', icon: MapPin, roles: ['director', 'manager', 'employee', 'delivery', 'sales'] },
    { path: '/analytics', label: 'Analytics', icon: TrendingUp, roles: ['director', 'manager'] },
    { path: '/alerts', label: 'Stock Alerts', icon: Calendar, roles: ['director', 'manager'] },
    { path: '/hr', label: 'Human Resources', icon: Users, roles: ['director', 'manager'] },
    { path: '/accounting', label: 'Accounting', icon: TrendingUp, roles: ['director'] },
    { path: '/deliveries', label: 'Deliveries', icon: Truck, roles: ['director', 'manager', 'delivery'] },
    { path: '/settings', label: 'Settings', icon: Settings, roles: ['director'] },
  ], []);

  // Filter nav items based on user role with fallback
  const filteredNavItems = useMemo(() => {
    const userRole = user?.role || '';
    return navItems.filter((item) => item.roles.includes(userRole));
  }, [user?.role, navItems]);

  // Safe navigation handler with anti-spam protection
  const handleNavigation = useCallback((path: string) => {
    // Prevent rapid consecutive navigations (anti-spam)
    const now = Date.now();
    const lastNavTime = parseInt(sessionStorage.getItem('lastNavTime') || '0', 10);
    
    if (now - lastNavTime < 300) { // 300ms debounce
      return;
    }
    
    // Prevent navigation to current page
    if (location.pathname === path && lastNavigationPath === path) {
      return;
    }
    
    sessionStorage.setItem('lastNavTime', now.toString());
    setLastNavigationPath(path);
    
    navigate(path);
    setMobileMenuOpen(false);
  }, [location.pathname, navigate, lastNavigationPath]);

  // Enhanced logout handler
  const handleLogout = useCallback(() => {
    try {
      logout();
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Logout error:', error);
      // Fallback: redirect to login anyway
      navigate('/login', { replace: true });
    }
  }, [logout, navigate]);

  // Navigation Link Component with proper event handling
  const NavButton = useCallback(({ item, isActive }: { item: NavItem; isActive: boolean }) => {
    const Icon = item.icon;
    
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              key={item.path}
              variant={isActive ? 'secondary' : 'ghost'}
              className="w-full justify-start relative 
                         border border-transparent hover:border-border 
                         transition-all duration-75
                         min-h-[44px] px-4 py-2
                         focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              onClick={(e: React.MouseEvent) => {
                // Prevent default and stop propagation
                e.preventDefault();
                e.stopPropagation();
                
                // Use requestAnimationFrame for smoother interaction
                requestAnimationFrame(() => {
                  handleNavigation(item.path);
                });
              }}
              onMouseDown={(e) => {
                // Prevent focus stealing on mobile
                e.preventDefault();
              }}
              aria-current={isActive ? 'page' : undefined}
            >
              {/* Container with pointer-events-none for all children */}
              <div className="flex items-center w-full pointer-events-none">
                <Icon className="mr-3 h-4 w-4 flex-shrink-0" />
                <span className="truncate text-sm font-medium">{item.label}</span>
              </div>
              
              {/* Active indicator */}
              {isActive && (
                <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-1 h-6 bg-primary rounded-r-md" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={8}>
            <p className="text-sm">{item.label}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }, [handleNavigation]);

  // Navigation links component
  const NavLinks = useCallback(() => {
    return (
      <nav className="space-y-1" role="navigation" aria-label="Main navigation">
        {filteredNavItems.map((item) => {
          const isActive = location.pathname === item.path || 
                          (item.path !== '/' && location.pathname.startsWith(item.path));
          
          return (
            <NavButton 
              key={item.path} 
              item={item} 
              isActive={isActive} 
            />
          );
        })}
      </nav>
    );
  }, [filteredNavItems, location.pathname, NavButton]);

  // Reset navigation tracking on path change
  useEffect(() => {
    setLastNavigationPath(location.pathname);
  }, [location.pathname]);

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            {/* Mobile Menu */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild className="lg:hidden">
                <Button 
                  variant="ghost" 
                  size="icon"
                  aria-label="Open navigation menu"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <div className="flex flex-col h-full">
                  <div className="p-6 border-b">
                    <div className="flex items-center gap-2">
                      <Package className="h-6 w-6 text-primary" />
                      <span className="text-lg font-bold">Wareflow</span>
                    </div>
                  </div>
                  <div className="flex-1 p-4 overflow-y-auto">
                    <NavLinks />
                  </div>
                </div>
              </SheetContent>
            </Sheet>
            
            {/* Logo */}
            <div className="flex items-center gap-2">
              <Package className="h-6 w-6 text-primary" />
              <span className="text-xl font-bold hidden sm:block">Wareflow</span>
            </div>
          </div>
          
          {/* User Info and Logout */}
          <div className="flex items-center gap-4">
            <div className="hidden md:block text-sm text-right">
              <p className="font-medium truncate max-w-[150px]">{user.firstName} {user.lastName}</p>
              <p className="text-xs text-muted-foreground capitalize truncate max-w-[150px]">{user.role}</p>
            </div>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={handleLogout}
                    aria-label="Log out"
                  >
                    <LogOut className="h-5 w-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Log out</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar - Desktop */}
        <aside className="hidden lg:block w-64 border-r min-h-[calc(100vh-4rem)] p-4 bg-muted/5">
          <NavLinks />
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-h-[calc(100vh-4rem)] overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default WareflowLayout;
