import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import LiveConnectionCounter from '@/components/LiveConnectionCounter';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  Users,
  TrendingUp,
  AlertCircle,
  Warehouse,
  MapPin,
  Clock,
  BarChart3,
} from 'lucide-react';
import { useState, useEffect } from 'react';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [productCount, setProductCount] = useState(0);
  const [stockValue, setStockValue] = useState(0);

  useEffect(() => {
    // Récupérer les statistiques des produits
    // Utiliser une URL relative pour que Vite proxy automatiquement vers le backend
    const apiUrl = '/api/products';
    console.log('Dashboard: Attempting to fetch products from:', apiUrl);
    
    fetch(apiUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    })
      .then(response => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .then(products => {
        console.log('Dashboard: Products fetched successfully, count:', products.length);
        setProductCount(products.length);
        
        // Calculer la valeur totale du stock
        const totalValue = products.reduce((sum: number, product: any) => {
          return sum + (product.prix || 0) * (product.stock_shelf || 0);
        }, 0);
        setStockValue(totalValue);
      })
      .catch(error => {
        console.error('Error fetching products:', error);
        
        // Tentative de secours avec l'URL directe
        console.log('Dashboard: Trying fallback to direct API URL...');
        fetch('/api/products')
          .then(response => response.json())
          .then(products => {
            console.log('Dashboard: Fallback API successful, products count:', products.length);
            setProductCount(products.length);
            const totalValue = products.reduce((sum: number, product: any) => {
              return sum + (product.prix || 0) * (product.stock_shelf || 0);
            }, 0);
            setStockValue(totalValue);
          })
          .catch(fallbackError => {
            console.error('Fallback also failed:', fallbackError);
          });
      });
  }, []);

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold">Welcome, {user?.firstName}!</h1>
          <p className="text-muted-foreground mt-2">
            Role: {user?.role.charAt(0).toUpperCase() + user?.role.slice(1)}
          </p>
        </div>
      </div>

      {/* Store Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Warehouse className="h-5 w-5" />
            Store Information
          </CardTitle>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Name</p>
            <p className="font-semibold">Wareflow</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              Location
            </p>
            <p className="font-semibold">Commercial Zone, Paris</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Area</p>
            <p className="font-semibold">1500 m²</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Hours
            </p>
            <p className="font-semibold text-sm">Mon-Sat: 9am-8pm<br />Sun: 10am-6pm</p>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Products</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{productCount}</div>
            <p className="text-xs text-muted-foreground">In stock</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Employees</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1</div>
            <p className="text-xs text-muted-foreground">Active staff</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Stock Value</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stockValue.toFixed(2)}€</div>
            <p className="text-xs text-muted-foreground">Total inventory</p>
          </CardContent>
        </Card>

        <LiveConnectionCounter />
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Quick access to main features</CardDescription>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Button 
            variant="outline" 
            className="h-auto flex-col gap-2 p-6"
            onClick={() => navigate('/inventory')}
          >
            <Package className="h-8 w-8" />
            <span>Inventory</span>
          </Button>
          <Button 
            variant="outline" 
            className="h-auto flex-col gap-2 p-6"
            onClick={() => navigate('/store-layout')}
          >
            <MapPin className="h-8 w-8" />
            <span>Store Layout</span>
          </Button>
          <Button 
            variant="outline" 
            className="h-auto flex-col gap-2 p-6"
            onClick={() => navigate('/reports')}
          >
            <BarChart3 className="h-8 w-8" />
            <span>Reports</span>
          </Button>
          {user?.role === 'director' && (
            <Button 
              variant="outline" 
              className="h-auto flex-col gap-2 p-6"
              onClick={() => navigate('/users')}
            >
              <Users className="h-8 w-8" />
              <span>Users</span>
            </Button>
          )}
        </CardContent>
      </Card>

      {/* System Info */}
      <Card>
        <CardHeader>
          <CardTitle>ERP System - StockFlow</CardTitle>
          <CardDescription>Real-time inventory management software</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium">System Status</p>
              <p className="text-sm text-muted-foreground">
                <span className="inline-block w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                Operational
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">Version</p>
              <p className="text-sm text-muted-foreground">StockFlow v2.1</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">Last sync</p>
              <p className="text-sm text-muted-foreground">A few seconds ago</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;