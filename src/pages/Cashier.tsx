import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Trash2, ShoppingCart, CreditCard, Banknote, CheckCircle } from 'lucide-react';
import { HTML5QRScanner } from '@/components/HTML5QRScanner';
import { useProducts } from '@/hooks/useDatabase';
import { Product } from '@/lib/db';
import apiClient from '@/lib/api-client';
import { db } from '@/lib/db';

interface CartItem {
  product: Product;
  quantity: number;
}

export default function Cashier() {
  const { user } = useAuth();
  const products = useProducts() || [];
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'check'>('card');

  const [useCameraScanner, setUseCameraScanner] = useState(true);

  const handleScan = async (code: string, scanType: 'qr' | 'rfid' = 'qr') => {
    try {
      // Search for product by barcode
      const product = products.find(p => p.barcode === code);

      if (!product) {
        toast.error(`Product not found (${scanType.toUpperCase()})`);
        return;
      }

      if (product.stock.shelf < 1) {
        toast.error(`${product.name}: Out of stock`);
        return;
      }

      const existingItem = cart.find(item => item.product.id === product.id);
      if (existingItem) {
        if (existingItem.quantity >= product.stock.shelf) {
          toast.error(`Insufficient stock (${product.stock.shelf} available)`);
          return;
        }
        setCart(cart.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        ));
      } else {
        setCart([...cart, { product, quantity: 1 }]);
      }

      const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbL1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DYvmwhBSuBzvLZiTYIG2m98OScTgwOUKvm8LhhGwU4ktjyzHksBSV5y/HajT0IFV+1692nVRIJSKDk9L1nHwQsgdDy24o4CBtpvfDlnE4MDU+r5O+4YRoFN5HY8st6LAYmec3z3I8+CBRftuvep1YRCEeg4/S9aCAELIHR8tuJOQgbab3w5ZxODA1Pq+TvuGAZBTiQ2PLLejAGJnrO8t+ROQcUX7bq3aVWEQhHn+P0vmggBCt/0fLaiTYIG2m98OSbTgwOUKvk77dcGAU3ktfyy3ozBiR6zvLfkToHFF+16t2nVREISJ/j875pHwUrfM/y2Yg2CBpouO7km04MDlCq5e+4YBkFN5LX8st6MwYkebvv3Yk2Bw==');
      audio.play().catch(() => {});

      // Record scan history
      await db.scanHistory.add({
        productId: product.id!,
        productName: product.name,
        barcode: product.barcode || '',
        timestamp: new Date().toISOString(),
        user: user?.firstName || 'Guest',
        location: 'Cashier',
        scanType: scanType,
        quantity: 1
      });

      toast.success(`${product.name} added (${scanType.toUpperCase()})`);
    } catch (error) {
      toast.error('Error scanning product');
      console.error(error);
    }
  };

  const removeFromCart = (productId: number) => {
    setCart(cart.filter(item => item.product.id !== productId));
  };

  const updateQuantity = (productId: number, newQuantity: number) => {
    const item = cart.find(i => i.product.id === productId);
    if (!item) return;

    if (newQuantity < 1) {
      removeFromCart(productId);
      return;
    }

    if (newQuantity > item.product.stock.shelf) {
      toast.error('Insufficient stock');
      return;
    }

    setCart(cart.map(i => 
      i.product.id === productId 
        ? { ...i, quantity: newQuantity }
        : i
    ));
  };

  const calculateTotal = () => {
    return cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error('Empty cart');
      return;
    }

    try {
      // Try to record the sale via API
      try {
        for (const item of cart) {
          await apiClient.createSale({
            product_id: item.product.id,
            product_name: item.product.name,
            quantity: item.quantity,
            unit_price: item.product.price,
            total_amount: item.product.price * item.quantity,
            employee_id: user?.id || 'unknown',
            customer_name: 'Customer',
            sale_type: 'retail'
          });

          // Update stock via API
          await apiClient.updateStock(item.product.id, {
            movement_type: 'out',
            quantity: item.quantity,
            reason: `Sale by ${user?.firstName} ${user?.lastName}`,
            employee_id: user?.id || 'unknown'
          });
        }
      } catch (apiError) {
        // If API fails, use local database as fallback
        console.warn('API call failed, using local database:', apiError);
        
        // Use local database operations here
        // For now, just log the sale locally
        const saleData = {
          cartItems: cart,
          total: calculateTotal(),
          employee: user,
          timestamp: new Date().toISOString(),
          paymentMethod
        };
        
        // Store sale in localStorage as a simple fallback
        const existingSales = JSON.parse(localStorage.getItem('localSales') || '[]');
        existingSales.push(saleData);
        localStorage.setItem('localSales', JSON.stringify(existingSales));
        
        toast.info('Sale recorded locally (backend offline)');
      }

      toast.success(`✅ Sale recorded: ${calculateTotal().toFixed(2)}€`);
      setCart([]);
    } catch (error) {
      toast.error('Error recording sale');
      console.error(error);
    }
  };

  const total = calculateTotal();

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <ShoppingCart className="h-8 w-8" />
          Cashier
        </h1>
        <Badge variant="secondary" className="text-lg px-4 py-2">
          {user?.firstName} {user?.lastName}
        </Badge>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Scan Product</span>
              <div className="flex gap-2">
                <Button
                  variant={useCameraScanner ? "default" : "outline"}
                  size="sm"
                  onClick={() => setUseCameraScanner(true)}
                >
                  Camera Scanner
                </Button>
                <Button
                  variant={!useCameraScanner ? "default" : "outline"}
                  size="sm"
                  onClick={() => setUseCameraScanner(false)}
                >
                  Manual Input
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {useCameraScanner ? (
              <HTML5QRScanner 
                onScan={handleScan}
                title="Barcode Scanner"
                description="Scan QR codes or product barcodes"
              />
            ) : (
              <div className="space-y-4">
                <Input 
                  placeholder="Enter barcode or QR code manually"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleScan(e.currentTarget.value);
                      e.currentTarget.value = '';
                    }
                  }}
                />
                <Button onClick={() => {
                  const input = document.querySelector('input[placeholder="Enter barcode or QR code manually"]') as HTMLInputElement;
                  if (input && input.value) {
                    handleScan(input.value);
                    input.value = '';
                  }
                }}>
                  Add Manually
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cart ({cart.length} items)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {cart.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Empty cart - Scan a product
              </p>
            ) : (
              <>
                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                  {cart.map((item) => (
                    <div key={item.product.id} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium">{item.product.name}</p>
                        <p className="text-sm text-muted-foreground">{item.product.price}€ × {item.quantity}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min="1"
                          max={item.product.stock.shelf}
                          value={item.quantity}
                          onChange={(e) => updateQuantity(item.product.id, parseInt(e.target.value) || 1)}
                          className="w-16"
                        />
                        <p className="font-bold w-20 text-right">{(item.product.price * item.quantity).toFixed(2)}€</p>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeFromCart(item.product.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-4 space-y-4">
                  <div className="flex justify-between items-center text-2xl font-bold">
                    <span>TOTAL</span>
                    <span>{total.toFixed(2)}€</span>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant={paymentMethod === 'card' ? 'default' : 'outline'}
                      className="flex-1"
                      onClick={() => setPaymentMethod('card')}
                    >
                      <CreditCard className="h-4 w-4 mr-2" />
                      Card
                    </Button>
                    <Button
                      variant={paymentMethod === 'cash' ? 'default' : 'outline'}
                      className="flex-1"
                      onClick={() => setPaymentMethod('cash')}
                    >
                      <Banknote className="h-4 w-4 mr-2" />
                      Cash
                    </Button>
                    <Button
                      variant={paymentMethod === 'check' ? 'default' : 'outline'}
                      className="flex-1"
                      onClick={() => setPaymentMethod('check')}
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Check
                    </Button>
                  </div>

                  <Button onClick={handleCheckout} size="lg" className="w-full">
                    Complete Sale
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
