import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { MapPin, Navigation, Package, Clock, TrendingUp, Plus, Car, AlertCircle, Play, ListChecks } from 'lucide-react';
import { toast } from 'sonner';
import DeliveryMap from '@/components/DeliveryMap';
import AddressAutocomplete from '@/components/AddressAutocomplete';
import { Product, PRODUCTS } from '@/data/products';

interface SelectedProduct {
  product: Product;
  quantity: number;
}

interface DeliveryOrder {
  id: string;
  customer: string;
  address: string;
  products: SelectedProduct[];
  status: 'pending' | 'in-progress' | 'delivered';
  priority: 'low' | 'medium' | 'high';
  lat?: number;
  lng?: number;
}

interface TripDetails {
  distance: string;
  duration: string;
  trafficConditions: string;
  estimatedArrival: string;
  currentSpeed: string;
  progress: number;
  nextStop: string;
  timeRemaining: string;
}

interface MultiAddressRoute {
  optimizedOrder: DeliveryOrder[];
  totalDistance: number;
  totalDuration: number;
  currentStopIndex: number;
}

interface MultiAddressRoute {
  optimizedOrder: DeliveryOrder[];
  totalDistance: number;
  totalDuration: number;
  currentStopIndex: number;
}

const MOCK_ORDERS: DeliveryOrder[] = [
  {
    id: '1',
    customer: 'Jean Martin',
    address: '15 Rue de Rivoli, 75001 Paris',
    products: [
      { product: PRODUCTS[0], quantity: 2 },
      { product: PRODUCTS[5], quantity: 1 }
    ],
    status: 'pending',
    priority: 'high',
    lat: 48.8566,
    lng: 2.3522
  },
  {
    id: '2',
    customer: 'Sophie Dubois',
    address: '28 Avenue des Champs-Élysées, 75008 Paris',
    products: [
      { product: PRODUCTS[3], quantity: 1 }
    ],
    status: 'pending',
    priority: 'medium',
    lat: 48.8738,
    lng: 2.2950
  },
  {
    id: '3',
    customer: 'Pierre Leclerc',
    address: '42 Boulevard Saint-Germain, 75005 Paris',
    products: [
      { product: PRODUCTS[1], quantity: 3 },
      { product: PRODUCTS[7], quantity: 2 }
    ],
    status: 'in-progress',
    priority: 'high',
    lat: 48.8534,
    lng: 2.3488
  },
  {
    id: '4',
    customer: 'Marie Rousseau',
    address: '7 Place de la Bastille, 75011 Paris',
    products: [
      { product: PRODUCTS[4], quantity: 1 },
      { product: PRODUCTS[9], quantity: 1 }
    ],
    status: 'pending',
    priority: 'low',
    lat: 48.8534,
    lng: 2.3697
  },
];

const Delivery = () => {
  const [orders, setOrders] = useState<DeliveryOrder[]>(MOCK_ORDERS);
  const [optimizing, setOptimizing] = useState(false);
  const [showMap, setShowMap] = useState(true);
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [newCustomer, setNewCustomer] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>([]);
  const [activeDelivery, setActiveDelivery] = useState<string | null>(null);
  const [tripDetails, setTripDetails] = useState<TripDetails | null>(null);
  const [currentLocation, setCurrentLocation] = useState<{lat: number, lng: number} | null>(null);
  const [multiAddressRoute, setMultiAddressRoute] = useState<MultiAddressRoute | null>(null);
  const [isSelectingProducts, setIsSelectingProducts] = useState(false);
  const [selectedLat, setSelectedLat] = useState<number | null>(null);
  const [selectedLng, setSelectedLng] = useState<number | null>(null);

  // Product selection handlers
  const handleProductSelect = (product: Product, quantity: number) => {
    setSelectedProducts(prev => {
      const existingIndex = prev.findIndex(p => p.product.id === product.id);
      if (existingIndex >= 0) {
        const updated = [...prev];
        if (quantity === 0) {
          updated.splice(existingIndex, 1);
        } else {
          updated[existingIndex] = { product, quantity };
        }
        return updated;
      } else if (quantity > 0) {
        return [...prev, { product, quantity }];
      }
      return prev;
    });
  };

  const getProductQuantity = (productId: number) => {
    const selected = selectedProducts.find(p => p.product.id === productId);
    return selected ? selected.quantity : 0;
  };

  // Handle address selection with geocoding
  const handleAddressChange = (address: string, lat?: number, lng?: number) => {
    setNewAddress(address);
    if (lat && lng) {
      setSelectedLat(lat);
      setSelectedLng(lng);
    } else {
      setSelectedLat(null);
      setSelectedLng(null);
    }
  };

  // Multi-address navigation
  const startAllDeliveries = () => {
    const pendingOrders = orders.filter(order => order.status === 'pending');
    if (pendingOrders.length === 0) {
      toast.error('No pending deliveries to start');
      return;
    }

    // Simple optimization: sort by priority and then by distance
    const optimizedOrder = [...pendingOrders].sort((a, b) => {
      const priorityScore = { high: 3, medium: 2, low: 1 };
      if (priorityScore[b.priority] !== priorityScore[a.priority]) {
        return priorityScore[b.priority] - priorityScore[a.priority];
      }
      return 0;
    });

    setMultiAddressRoute({
      optimizedOrder,
      totalDistance: optimizedOrder.length * 5 + Math.random() * 10,
      totalDuration: optimizedOrder.length * 15 + Math.random() * 30,
      currentStopIndex: 0
    });

    // Start the first delivery
    if (optimizedOrder.length > 0) {
      handleStartDelivery(optimizedOrder[0].id);
    }

    toast.success(`Started multi-address route with ${optimizedOrder.length} stops`);
  };

  const goToNextStop = () => {
    if (!multiAddressRoute) return;

    const { currentStopIndex, optimizedOrder } = multiAddressRoute;
    
    // Complete current delivery
    if (currentStopIndex < optimizedOrder.length) {
      handleStopDelivery();
    }

    // Move to next stop
    if (currentStopIndex < optimizedOrder.length - 1) {
      setMultiAddressRoute(prev => prev ? {
        ...prev,
        currentStopIndex: prev.currentStopIndex + 1
      } : null);
      
      // Start next delivery after a short delay
      setTimeout(() => {
        handleStartDelivery(optimizedOrder[currentStopIndex + 1].id);
      }, 1000);
    } else {
      // Route completed
      setMultiAddressRoute(null);
      toast.success('Multi-address route completed!');
    }
  };

  // Simulate current location
  useEffect(() => {
    const getCurrentLocation = () => {
      // Default to Paris center for demo
      setCurrentLocation({ lat: 48.8566, lng: 2.3522 });
    };
    getCurrentLocation();
  }, []);

  // Simulate trip details when driving
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (activeDelivery) {
      const activeOrder = orders.find(o => o.id === activeDelivery);
      const startTime = Date.now();
      const totalDuration = 25 * 60 * 1000; // 25 minutes total
      
      // Update trip details every 5 seconds
      interval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min((elapsed / totalDuration) * 100, 100);
        const timeRemaining = Math.max(0, totalDuration - elapsed);
        
        setTripDetails({
          distance: `${(Math.random() * 20 + 5).toFixed(1)} km`,
          duration: `${Math.floor(Math.random() * 30 + 15)} min`,
          trafficConditions: ['Light', 'Moderate', 'Heavy'][Math.floor(Math.random() * 3)],
          estimatedArrival: new Date(Date.now() + timeRemaining).toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
          }),
          currentSpeed: `${Math.floor(Math.random() * 20 + 30)} km/h`,
          progress: Math.round(progress),
          nextStop: activeOrder?.customer || 'Next Delivery',
          timeRemaining: `${Math.floor(timeRemaining / 60000)}:${Math.floor((timeRemaining % 60000) / 1000).toString().padStart(2, '0')}`
        });
      }, 5000);
    }

    return () => clearInterval(interval);
  }, [activeDelivery, orders]);

  // Coordonnées fictives pour la démo
  const deliveryLocations = orders
    .filter(o => o.status !== 'delivered')
    .map((order) => ({
      lat: order.lat || 48.8566 + (Math.random() - 0.5) * 0.1,
      lng: order.lng || 2.3522 + (Math.random() - 0.5) * 0.1,
      label: order.customer
    }));

  const handleAddAddress = () => {
    if (newCustomer.trim() && newAddress.trim() && selectedProducts.length > 0 && selectedLat && selectedLng) {
      const newOrder: DeliveryOrder = {
        id: Date.now().toString(),
        customer: newCustomer,
        address: newAddress,
        products: selectedProducts,
        status: 'pending',
        priority: 'medium',
        lat: selectedLat,
        lng: selectedLng
      };
      setOrders(prev => [...prev, newOrder]);
      setNewCustomer('');
      setNewAddress('');
      setSelectedProducts([]);
      setSelectedLat(null);
      setSelectedLng(null);
      setIsAddingAddress(false);
      toast.success('Delivery address added successfully with accurate coordinates!');
    } else {
      toast.error('Please fill in customer name, select a valid address from suggestions, and select at least one product');
    }
  };

  const handleStartDelivery = (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    
    setActiveDelivery(orderId);
    setOrders(prev => prev.map(order => 
      order.id === orderId ? { ...order, status: 'in-progress' } : order
    ));
    
    // Initial trip details
    setTripDetails({
      distance: '15.2 km',
      duration: '25 min',
      trafficConditions: 'Moderate',
      estimatedArrival: new Date(Date.now() + 1500000).toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
      }),
      currentSpeed: '35 km/h',
      progress: 0,
      nextStop: order.customer,
      timeRemaining: '25:00'
    });
    
    toast.success(`Delivery to ${order.customer} started! Navigation active.`);
  };

  const handleStopDelivery = () => {
    if (activeDelivery) {
      setOrders(prev => prev.map(order => 
        order.id === activeDelivery ? { ...order, status: 'delivered' } : order
      ));
    }
    setActiveDelivery(null);
    setTripDetails(null);
    toast.success('Delivery completed!');
  };

  const optimizeRoute = () => {
    setOptimizing(true);
    toast.info('Route optimization in progress...');

    setTimeout(() => {
      const sortedOrders = [...orders].sort((a, b) => {
        const priorityScore = { high: 3, medium: 2, low: 1 };
        return priorityScore[b.priority] - priorityScore[a.priority];
      });
      setOrders(sortedOrders);
      setOptimizing(false);
      toast.success('Route optimized successfully!');
    }, 2000);
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      pending: 'warning' as const,
      'in-progress': 'default' as const,
      delivered: 'success' as const,
    };
    const labels = {
      pending: 'Pending',
      'in-progress': 'In Progress',
      delivered: 'Delivered',
    };
    return <Badge variant={variants[status as keyof typeof variants]}>{labels[status as keyof typeof labels]}</Badge>;
  };

  const getPriorityBadge = (priority: string) => {
    const variants = {
      high: 'destructive' as const,
      medium: 'warning' as const,
      low: 'success' as const,
    };
    const labels = {
      high: 'Urgent',
      medium: 'Normal',
      low: 'Low',
    };
    return <Badge variant={variants[priority as keyof typeof variants]}>{labels[priority as keyof typeof labels]}</Badge>;
  };

  const pendingOrders = orders.filter((o) => o.status === 'pending').length;
  const inProgressOrders = orders.filter((o) => o.status === 'in-progress').length;
  const totalProducts = orders.reduce((sum, o) => sum + o.products.reduce((pSum, p) => pSum + p.quantity, 0), 0);

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header with Enhanced Controls */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Deliveries & Navigation</h1>
          <p className="text-muted-foreground mt-1">Manage deliveries with real-time tracking and navigation</p>
        </div>
        <div className="flex gap-2">
          {/* Add Address Button */}
          <Button 
            onClick={() => setIsAddingAddress(true)}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Address
          </Button>
          
          {/* Start All Deliveries Button */}
          {!activeDelivery && !multiAddressRoute && (
            <Button 
              onClick={startAllDeliveries}
              variant="secondary"
              className="flex items-center gap-2"
            >
              <Play className="h-4 w-4" />
              Start All Deliveries
            </Button>
          )}
          
          {/* Start Drive Button - Only visible when there's an active delivery */}
          {activeDelivery ? (
            <Button 
              onClick={handleStopDelivery}
              variant="destructive"
              className="flex items-center gap-2"
            >
              <AlertCircle className="h-4 w-4" />
              Stop Drive
            </Button>
          ) : (
            <Button onClick={optimizeRoute} disabled={optimizing}>
              <Navigation className="mr-2 h-4 w-4" />
              {optimizing ? 'Optimizing...' : 'Optimize Route'}
            </Button>
          )}
        </div>
      </div>

      {/* Multi-Address Route Display */}
      {multiAddressRoute && (
        <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <ListChecks className="h-5 w-5 text-purple-600" />
              Multi-Address Route
            </CardTitle>
            <CardDescription>
              {multiAddressRoute.currentStopIndex + 1} of {multiAddressRoute.optimizedOrder.length} stops • 
              Total: {multiAddressRoute.totalDistance.toFixed(1)} km • {Math.round(multiAddressRoute.totalDuration)} min
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-4 gap-4 mb-4">
              <div className="text-center">
                <div className="text-sm text-muted-foreground">Current Stop</div>
                <div className="text-2xl font-bold text-purple-600">{multiAddressRoute.currentStopIndex + 1}</div>
              </div>
              <div className="text-center">
                <div className="text-sm text-muted-foreground">Total Stops</div>
                <div className="text-2xl font-bold text-pink-600">{multiAddressRoute.optimizedOrder.length}</div>
              </div>
              <div className="text-center">
                <div className="text-sm text-muted-foreground">Total Distance</div>
                <div className="text-2xl font-bold text-blue-600">{multiAddressRoute.totalDistance.toFixed(1)} km</div>
              </div>
              <div className="text-center">
                <div className="text-sm text-muted-foreground">Total Duration</div>
                <div className="text-2xl font-bold text-green-600">{Math.round(multiAddressRoute.totalDuration)} min</div>
              </div>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium">Route Stops:</h4>
              {multiAddressRoute.optimizedOrder.map((order, index) => (
                <div key={order.id} className={`flex items-center gap-3 p-2 rounded ${
                  index === multiAddressRoute.currentStopIndex ? 'bg-purple-100 border border-purple-200' :
                  index < multiAddressRoute.currentStopIndex ? 'bg-green-50 text-green-700' : 'bg-gray-50'
                }`}>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    index === multiAddressRoute.currentStopIndex ? 'bg-purple-600 text-white' :
                    index < multiAddressRoute.currentStopIndex ? 'bg-green-600 text-white' : 'bg-gray-300'
                  }`}>
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium">{order.customer}</div>
                    <div className="text-sm text-muted-foreground">{order.address}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">{order.products.reduce((sum, p) => sum + p.quantity, 0)} items</div>
                    <div className="text-sm text-muted-foreground">{order.priority}</div>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="flex gap-2 mt-4">
              <Button onClick={goToNextStop} className="flex-1">
                <Play className="mr-2 h-4 w-4" />
                {multiAddressRoute.currentStopIndex < multiAddressRoute.optimizedOrder.length - 1 ? 
                  'Next Stop' : 'Complete Route'
                }
              </Button>
              <Button variant="outline" onClick={() => setMultiAddressRoute(null)}>
                Cancel Route
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Trip Details Display - Only shown when driving */}
      {tripDetails && (
        <Card className="bg-gradient-to-r from-blue-50 to-green-50 border-blue-200">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <Car className="h-5 w-5 text-blue-600" />
              Active Delivery Navigation
            </CardTitle>
            <CardDescription>
              Real-time trip information • Next Stop: {tripDetails.nextStop}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Progress Bar */}
            <div className="mb-6">
              <div className="flex justify-between text-sm text-muted-foreground mb-2">
                <span>Delivery Progress</span>
                <span>{tripDetails.progress}% Complete</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div 
                  className="bg-gradient-to-r from-blue-500 to-green-500 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${tripDetails.progress}%` }}
                ></div>
              </div>
            </div>
            
            <div className="grid md:grid-cols-6 gap-4">
              <div className="text-center">
                <div className="text-sm text-muted-foreground">Distance</div>
                <div className="text-2xl font-bold text-blue-600">{tripDetails.distance}</div>
              </div>
              <div className="text-center">
                <div className="text-sm text-muted-foreground">Travel Time</div>
                <div className="text-2xl font-bold text-green-600">{tripDetails.duration}</div>
              </div>
              <div className="text-center">
                <div className="text-sm text-muted-foreground">Traffic</div>
                <div className={`text-2xl font-bold ${
                  tripDetails.trafficConditions === 'Light' ? 'text-green-600' :
                  tripDetails.trafficConditions === 'Moderate' ? 'text-yellow-600' :
                  'text-red-600'
                }`}>
                  {tripDetails.trafficConditions}
                </div>
              </div>
              <div className="text-center">
                <div className="text-sm text-muted-foreground">ETA</div>
                <div className="text-2xl font-bold text-purple-600">{tripDetails.estimatedArrival}</div>
              </div>
              <div className="text-center">
                <div className="text-sm text-muted-foreground">Speed</div>
                <div className="text-2xl font-bold text-orange-600">{tripDetails.currentSpeed}</div>
              </div>
              <div className="text-center">
                <div className="text-sm text-muted-foreground">Time Remaining</div>
                <div className="text-2xl font-bold text-red-600">{tripDetails.timeRemaining}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Package className="h-4 w-4" />
              En Attente
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingOrders}</div>
            <p className="text-xs text-muted-foreground">commandes à livrer</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Navigation className="h-4 w-4" />
              En Cours
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inProgressOrders}</div>
            <p className="text-xs text-muted-foreground">livraisons actives</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Package className="h-4 w-4" />
              Total Produits
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalProducts}</div>
            <p className="text-xs text-muted-foreground">articles à livrer</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Taux de Livraison
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">96.5%</div>
            <p className="text-xs text-muted-foreground">dans les délais</p>
          </CardContent>
        </Card>
      </div>

      {/* Enhanced Google Maps with Traffic Info */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Interactive Delivery Map</CardTitle>
              <CardDescription>
                {activeDelivery ? 'Real-time navigation active' : 'Select an address to start navigation'}
                {tripDetails && (
                  <span className="ml-2 text-blue-600">• Traffic: {tripDetails.trafficConditions}</span>
                )}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowMap(!showMap)}>
                {showMap ? 'Hide' : 'Show'} Map
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
              {showMap ? (
            <div className="relative">
              <DeliveryMap 
                deliveryAddresses={deliveryLocations} 
                onMarkerClick={(addr) => {
                  const order = orders.find(o => o.customer === addr.label);
                  if (order && order.status !== 'delivered' && !activeDelivery) {
                    handleStartDelivery(order.id);
                  }
                }}
                activeDelivery={activeDelivery ? orders.find(o => o.id === activeDelivery)?.customer || null : null}
              />
              {activeDelivery && (
                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
                  <div className="text-sm font-medium text-green-600">🚗 Navigation Active</div>
                  {tripDetails && (
                    <div className="text-xs text-muted-foreground mt-1">
                      ETA: {tripDetails.estimatedArrival}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="w-full h-96 bg-accent rounded-lg flex items-center justify-center">
              <p className="text-muted-foreground">Map hidden</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Enhanced Orders List with Detailed Product Information */}
      <Card>
        <CardHeader>
          <CardTitle>Delivery List</CardTitle>
          <CardDescription>{orders.length} order(s) to process • {totalProducts} total items</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {orders.map((order, index) => (
              <div 
                key={order.id} 
                className={`flex items-center gap-4 p-4 border rounded-lg transition-colors ${
                  activeDelivery === order.id 
                    ? 'bg-green-50 border-green-200 shadow-sm' 
                    : 'hover:bg-accent'
                }`}
              >
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 font-bold">
                  {index + 1}
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold">{order.customer}</h3>
                    {getStatusBadge(order.status)}
                    {getPriorityBadge(order.priority)}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                    <MapPin className="h-4 w-4" />
                    {order.address}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {order.products.slice(0, 3).map((selectedProduct, idx) => (
                      <Badge key={idx} variant="outline" className="text-xs">
                        {selectedProduct.product.name} ×{selectedProduct.quantity}
                      </Badge>
                    ))}
                    {order.products.length > 3 && (
                      <Badge variant="secondary" className="text-xs">
                        +{order.products.length - 3} more
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="text-right space-y-1">
                  <div className="font-semibold">{order.products.reduce((sum, p) => sum + p.quantity, 0)} items</div>
                  <div className="text-sm text-muted-foreground">
                    {order.products.length} product(s)
                  </div>
                  {activeDelivery === order.id ? (
                    <Button variant="destructive" size="sm" onClick={handleStopDelivery}>
                      <AlertCircle className="mr-2 h-3 w-3" />
                      Stop
                    </Button>
                  ) : (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => handleStartDelivery(order.id)}
                      disabled={order.status === 'delivered'}
                    >
                      <Navigation className="mr-2 h-3 w-3" />
                      {order.status === 'delivered' ? 'Delivered' : 'Start Drive'}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Add Address Dialog */}
      <Dialog open={isAddingAddress} onOpenChange={setIsAddingAddress}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add New Delivery Address</DialogTitle>
            <DialogDescription>
              Enter the customer details, delivery address, and select products to deliver.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="customer">Customer Name</Label>
              <Input
                id="customer"
                value={newCustomer}
                onChange={(e) => setNewCustomer(e.target.value)}
                placeholder="Enter customer name"
              />
            </div>
            <div className="space-y-2">
              <AddressAutocomplete
                value={newAddress}
                onChange={handleAddressChange}
                label="Delivery Address"
                placeholder="Start typing to search for address..."
                required={true}
              />
            </div>
            
            {/* Product Selection Section */}
            <div className="space-y-3">
              <Label>Select Products</Label>
              <div className="border rounded-lg p-4 max-h-60 overflow-y-auto">
                <div className="grid gap-3">
                  {PRODUCTS.map((product) => (
                    <div key={product.id} className="flex items-center justify-between p-2 border rounded hover:bg-accent">
                      <div className="flex items-center gap-3">
                        <img 
                          src={product.image} 
                          alt={product.name}
                          className="w-10 h-10 object-cover rounded"
                        />
                        <div>
                          <div className="font-medium">{product.name}</div>
                          <div className="text-sm text-muted-foreground">${product.price.toFixed(2)}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleProductSelect(product, Math.max(0, getProductQuantity(product.id) - 1))}
                          disabled={getProductQuantity(product.id) === 0}
                        >
                          -
                        </Button>
                        <span className="w-8 text-center">{getProductQuantity(product.id)}</span>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleProductSelect(product, getProductQuantity(product.id) + 1)}
                        >
                          +
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* Selected Products Summary */}
              {selectedProducts.length > 0 && (
                <div className="p-3 bg-accent rounded-lg">
                  <div className="text-sm font-medium mb-2">Selected Products:</div>
                  <div className="space-y-1">
                    {selectedProducts.map((selectedProduct) => (
                      <div key={selectedProduct.product.id} className="flex justify-between text-sm">
                        <span>{selectedProduct.product.name}</span>
                        <span className="font-medium">×{selectedProduct.quantity}</span>
                      </div>
                    ))}
                  </div>
                  <div className="text-sm font-medium mt-2">
                    Total: {selectedProducts.reduce((sum, p) => sum + p.quantity, 0)} items
                  </div>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setIsAddingAddress(false);
              setSelectedProducts([]);
            }}>
              Cancel
            </Button>
            <Button onClick={handleAddAddress} disabled={selectedProducts.length === 0}>
              <MapPin className="mr-2 h-4 w-4" />
              Add Address ({selectedProducts.reduce((sum, p) => sum + p.quantity, 0)} items)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Delivery;