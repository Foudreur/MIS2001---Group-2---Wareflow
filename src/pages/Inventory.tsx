import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Search, AlertCircle, Package, Download, QrCode, RefreshCw, Camera, Grid, List, ExternalLink, ShoppingCart } from 'lucide-react';
import { toast } from 'sonner';
// Remove the conflicting Product import and use LocalProduct consistently
import QRCodeLib from 'qrcode';
import { useProducts } from '@/hooks/useDatabase';
// import { apiClient } from '@/utils/api-client'; // Commented out as API methods are not currently used
import { useAuth } from '@/contexts/AuthContext';

// Define a local Product interface that matches the component's usage
interface LocalProduct {
  id: number;
  name: string;
  barcode: string;
  price: number;
  dimensions: string;
  brand: string;
  supplier: string;
  description: string;
  position: string;
  stock: {
    shelf: number;
    warehouse: number;
  };
  other_details: string;
  facing: number;
  reorder_threshold?: number;
  cost_price?: number;
  qrCode?: string;
  rfidTag?: string;
  restockThreshold?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

// Function to map API data with French keys to frontend English keys
const mapApiProductToFrontend = (apiProduct: any): LocalProduct | null => {
  if (!apiProduct) return null;
  
  try {
    // Check if it's already in English format (has 'name' key)
    if (apiProduct.name) {
      return apiProduct as LocalProduct;
    }
    
    // Map French keys to English keys
    const mappedProduct: LocalProduct = {
      id: apiProduct.id || apiProduct.product_id || 0,
      name: apiProduct.nom || apiProduct.name || 'Unknown Product',
      barcode: apiProduct.code_barres || apiProduct.barcode || '',
      price: apiProduct.prix || apiProduct.price || 0,
      dimensions: apiProduct.dimensions || '',
      brand: apiProduct.brand || apiProduct.marque || '',
      supplier: apiProduct.supplier || apiProduct.fournisseur || '',
      description: apiProduct.description || '',
      position: apiProduct.position || '',
      stock: {
        shelf: apiProduct.stock?.shelf || apiProduct.stock_etagere || 0,
        warehouse: apiProduct.stock?.warehouse || apiProduct.stock_reserve || 0
      },
      other_details: apiProduct.other_details || '',
      facing: apiProduct.facing || 1,
      reorder_threshold: apiProduct.reorder_threshold || 10,
      cost_price: apiProduct.cost_price || apiProduct.prix_cout || 0,
      qrCode: apiProduct.qrCode || '',
      rfidTag: apiProduct.rfidTag || '',
      restockThreshold: apiProduct.restockThreshold || 10,
      createdAt: apiProduct.createdAt || new Date(),
      updatedAt: apiProduct.updatedAt || new Date()
    };
    
    // Validate required fields
    if (!mappedProduct.id || !mappedProduct.name) {
      console.warn('Skipping invalid product after mapping:', apiProduct);
      return null;
    }
    
    return mappedProduct;
  } catch (error) {
    console.error('Error mapping API product:', error, apiProduct);
    return null;
  }
};

const Inventory = () => {
  const { user } = useAuth();
  const rawProducts = useProducts() || [];
  
  // Map API products to frontend format
  const products = rawProducts.map(product => mapApiProductToFrontend(product)).filter(Boolean) as LocalProduct[];
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<LocalProduct | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [activeTab, setActiveTab] = useState('inventory');
  const [qrCodes, setQrCodes] = useState<Record<number, string>>({});
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string>('');
  const [processingReservation, setProcessingReservation] = useState(false);
  const [manualBarcode, setManualBarcode] = useState<string>('');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(50);
  // const [displayMode, setDisplayMode] = useState<'table' | 'virtual'>('table'); // Not currently used

  // Handle product reservation/purchase
  const handleReservation = async (product: LocalProduct) => {
    if (!user) {
      toast.error('Please log in to reserve products');
      return;
    }

    // SAFE GUARD: Handle NaN and undefined values
    if ((Number(product.stock?.shelf) || 0) === 0) {
      toast.error(`${product.name} is out of stock`);
      return;
    }

    setProcessingReservation(true);
    
    try {
      // Create sale record (commented out for now - API endpoints may not be implemented)
      // await apiClient.createSale({
      //   product_id: product.id,
      //   product_name: product.name,
      //   quantity: 1,
      //   unit_price: product.price,
      //   total_amount: product.price,
      //   employee_id: user.id,
      //   customer_name: 'Customer',
      //   sale_type: 'reservation'
      // });

      // Update stock (commented out for now - API endpoints may not be implemented)
      // await apiClient.updateStock(product.id, {
      //   movement_type: 'out',
      //   quantity: 1,
      //   reason: `Reservation by ${user.firstName} ${user.lastName}`,
      //   employee_id: user.id
      // });

      toast.success(`Product reserved successfully! (Demo mode - no actual stock update)`);
      
      // Close the dialog
      setSelectedProduct(null);
      
      // Refresh products to show updated stock
      setRefreshing(true);
      setTimeout(() => setRefreshing(false), 500);
      
    } catch (error) {
      console.error('Reservation failed:', error);
      toast.error('Failed to reserve product. Please try again.');
    } finally {
      setProcessingReservation(false);
    }
  };

  // Update loading state when products are loaded
  useEffect(() => {
    if (rawProducts !== undefined) {
      setLoading(false);
    }
  }, [rawProducts]);

  // Performance-optimized QR code generation with fixed dependency
  useEffect(() => {
    if (rawProducts.length === 0) return;
    
    let isMounted = true;
    const codes: Record<number, string> = {};
    let processedCount = 0;

    const generateQRCodes = async () => {
      // Process products in batches to prevent UI freezing
      const batchSize = 5;
      const batches = [];
      
      for (let i = 0; i < products.length; i += batchSize) {
        batches.push(products.slice(i, i + batchSize));
      }

      for (const batch of batches) {
        if (!isMounted) break;
        
        const batchPromises = batch.map(async (product) => {
          // SAFE GUARD 1: Validate product data before generating QR code
          if (!product?.id || !product?.name) {
            console.warn('Skipping QR generation for invalid product:', product);
            return null;
          }
          
          try {
            const productUrl = `${window.location.origin}/product/${product.id}`;
            
            // SAFE GUARD 2: Validate URL before generating QR
            if (!productUrl || productUrl.includes('undefined') || productUrl.includes('null')) {
              console.warn('Invalid product URL for QR generation:', productUrl);
              return null;
            }
            
            const qrDataUrl = await QRCodeLib.toDataURL(productUrl, {
              width: 200, // Reduced size for better performance
              margin: 1,
              errorCorrectionLevel: "M", // Lower error correction for speed
              color: {
                dark: "#000000",
                light: "#FFFFFF",
              },
            });
            
            return { productId: product.id, qrDataUrl };
          } catch (error) {
            console.error(`Error generating QR code for product ${product.id}:`, error);
            return { productId: product.id, qrDataUrl: '' };
          }
        });

        try {
          const results = await Promise.all(batchPromises);
          
          if (!isMounted) break;
          
          // Update codes incrementally to prevent large state updates
          results.forEach(result => {
            if (result) {
              codes[result.productId] = result.qrDataUrl;
            }
          });
          
          processedCount += batch.length;
          
          // Update state every batch to show progress
          setQrCodes(prev => ({ ...prev, ...codes }));
          
          // Add small delay between batches to prevent UI freezing
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (error) {
          console.error('Error processing QR code batch:', error);
        }
      }
    };

    generateQRCodes();

    return () => {
      isMounted = false;
    };
  }, [rawProducts.length]); // Fixed: using primitive value instead of mutable array

  // Pagination logic
  const filteredProducts = products.filter((p) =>
    (p.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (p.barcode?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  // const paginatedProducts = filteredProducts.slice(startIndex, endIndex); // Not currently used

  // const handlePageChange = (newPage: number) => {
  //   setCurrentPage(Math.max(1, Math.min(newPage, totalPages)));
  // };

  // const handleItemsPerPageChange = (newItemsPerPage: number) => {
  //   setItemsPerPage(newItemsPerPage);
  //   setCurrentPage(1); // Reset to first page when changing items per page
  // };

  const refreshProducts = async () => {
    try {
      setRefreshing(true);
      // Force a re-render by updating state
      setLoading(false);
      toast.success('Products refreshed');
    } catch (error) {
      console.error('Error refreshing products:', error);
      toast.error('Failed to refresh products');
    } finally {
      setRefreshing(false);
    }
  };

  // SAFE GUARD: Handle NaN and undefined values in stock calculations
  const totalStock = products.reduce((sum, p) => sum + (Number(p.stock?.shelf) || 0) + (Number(p.stock?.warehouse) || 0), 0);
  const lowStockProducts = products.filter((p) => (Number(p.stock?.shelf) || 0) < 10);

  const getStockStatus = (product: LocalProduct) => {
    // SAFE GUARD: Handle NaN and undefined values
    const shelfStock = Number(product.stock?.shelf) || 0;
    if (shelfStock === 0) return { label: 'Out of Stock', variant: 'destructive' as const };
    if (shelfStock < 10) return { label: 'Low Stock', variant: 'warning' as const };
    return { label: 'In Stock', variant: 'success' as const };
  };

  const handleProductClick = async (product: LocalProduct) => {
    // SAFE GUARD: Validate product before processing
    if (!product?.id || !product?.name) {
      toast.error("Invalid product data");
      return;
    }
    
    setSelectedProduct(product);
    try {
      const productUrl = `${window.location.origin}/product/${product.id}`;
      
      // SAFE GUARD: Validate URL before generating QR
      if (!productUrl || productUrl.includes('undefined') || productUrl.includes('null')) {
        toast.error("Invalid product URL");
        return;
      }
      
      const qrDataUrl = await QRCodeLib.toDataURL(productUrl, {
        width: 400,
        margin: 2,
        errorCorrectionLevel: "H",
        color: {
          dark: "#000000",
          light: "#FFFFFF",
        },
      });
      setQrCodeUrl(qrDataUrl);
    } catch (error) {
      console.error("Error generating QR code:", error);
      toast.error("Failed to generate QR code");
      // SAFE GUARD: Set empty string to prevent crashes
      setQrCodeUrl('');
    }
  };

  const handleDownloadQR = () => {
    if (!qrCodeUrl || !selectedProduct) return;
    const link = document.createElement("a");
    link.href = qrCodeUrl;
    link.download = `qr-${selectedProduct.name.replace(/\s+/g, "-").toLowerCase()}.png`;
    document.body.appendChild(link);
    link.click();
    
    // Use setTimeout to ensure the click event is processed before removal
    setTimeout(() => {
      if (link.parentNode) {
        document.body.removeChild(link);
      }
    }, 100);
    
    toast.success(`QR code downloaded for ${selectedProduct.name}`);
  };

  const handleDownloadSingleQR = async (productId: number, productName: string) => {
    const qrDataUrl = qrCodes[productId];
    if (!qrDataUrl) return;

    try {
      const link = document.createElement("a");
      link.href = qrDataUrl;
      link.download = `qr-${productName.replace(/\s+/g, "-").toLowerCase()}.png`;
      document.body.appendChild(link);
      link.click();
      
      // Use setTimeout to ensure the click event is processed before removal
      setTimeout(() => {
        if (link.parentNode) {
          document.body.removeChild(link);
        }
      }, 100);
      
      toast.success(`QR code downloaded for ${productName}`);
    } catch (error) {
      toast.error("Failed to download QR code");
    }
  };

  const handleDownloadAllQR = async () => {
    try {
      for (const product of filteredProducts) {
        const qrDataUrl = qrCodes[product.id];
        if (!qrDataUrl) continue;

        const link = document.createElement("a");
        link.href = qrDataUrl;
        link.download = `qr-${product.name.replace(/\s+/g, "-").toLowerCase()}.png`;
        document.body.appendChild(link);
        link.click();
        
        // Use setTimeout to ensure the click event is processed before removal
        setTimeout(() => {
          if (link.parentNode) {
            document.body.removeChild(link);
          }
        }, 100);
        
        // Add small delay between downloads
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      toast.success(`QR codes downloaded for ${filteredProducts.length} products`);
    } catch (error) {
      toast.error("Failed to download QR codes");
    }
  };

  const startCamera = async () => {
    try {
      setScanError("");
      
      // Vérifier la compatibilité de l'API MediaDevices
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Camera API not supported in this browser");
      }
      
      // Vérifier si on est en HTTPS ou localhost (requis pour la caméra)
      if (!window.location.protocol.includes('https') && !window.location.hostname.includes('localhost')) {
        throw new Error("Camera access requires HTTPS or localhost connection");
      }
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: "environment",
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setScanning(true);
        
        // Démarrer la détection QR après un court délai
        setTimeout(() => startQRDetection(), 1000);
      }
    } catch (err) {
      console.error("Camera access error:", err);
      
      let errorMessage = "Unable to access camera. ";
      
      if (err instanceof Error) {
        if (err.message.includes("not supported")) {
          errorMessage += "Camera streaming is not supported by your browser. Please use a modern browser like Chrome, Firefox, or Edge.";
        } else if (err.message.includes("permission")) {
          errorMessage += "Please ensure you've granted camera permissions.";
        } else if (err.message.includes("HTTPS")) {
          errorMessage += "Camera access requires HTTPS. Please use localhost or deploy with HTTPS.";
        } else {
          errorMessage += err.message;
        }
      } else {
        errorMessage += "Please check your browser settings and ensure a camera is available.";
      }
      
      setScanError(errorMessage);
    }
  };

  // Fonction pour démarrer la détection QR
  const startQRDetection = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      setScanError("Canvas context not available for QR detection");
      return;
    }
    
    // Définir les dimensions du canvas
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    
    const detectQR = () => {
      if (!scanning || !videoRef.current || videoRef.current.paused || videoRef.current.ended) {
        return;
      }
      
      try {
        // Dessiner la vidéo sur le canvas
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Détection QR simple basée sur la couleur (logique simplifiée)
        // Dans une implémentation réelle, vous utiliseriez une bibliothèque comme jsQR
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        
        // Logique de détection simplifiée - à remplacer par une vraie librairie QR
        // Pour l'instant, on simule juste une détection
        
      } catch (error) {
        console.error("QR detection error:", error);
        setScanError("QR detection failed. Please try again.");
      }
      
      // Continuer la détection
      if (scanning) {
        requestAnimationFrame(detectQR);
      }
    };
    
    detectQR();
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
    }
    setScanning(false);
    setScanError("");
  };

  // Bouton de démarrage/arrêt du scanner
  const toggleScanner = () => {
    if (scanning) {
      stopCamera();
    } else {
      startCamera();
    }
  };

  // Gestion de la saisie manuelle du code barre
  const handleManualBarcodeSubmit = () => {
    if (!manualBarcode.trim()) return;
    
    // Rechercher le produit par code barre
    const foundProduct = products.find(p => 
      p.code_barres && p.code_barres.toString().includes(manualBarcode.trim())
    );
    
    if (foundProduct) {
      setSelectedProduct(foundProduct);
      setManualBarcode('');
      toast.success(`Produit trouvé: ${foundProduct.nom}`);
    } else {
      toast.error(`Aucun produit trouvé avec le code barre: ${manualBarcode}`);
    }
  };

  // SAFE LOADING SYSTEM: 3-State Management
  if (loading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Inventory & QR Management</h1>
            <p className="text-muted-foreground mt-1">
              Manage products, stock levels, and QR codes (Centralized Data Server)
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" disabled>
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              Loading...
            </Button>
            <Button disabled>
              <Plus className="mr-2 h-4 w-4" />
              Add Product
            </Button>
          </div>
        </div>
        
        {/* Loading State */}
        <div className="flex items-center justify-center py-20">
          <div className="text-center space-y-4">
            <RefreshCw className="h-12 w-12 mx-auto animate-spin text-primary" />
            <h2 className="text-xl font-semibold">Loading Inventory...</h2>
            <p className="text-muted-foreground">Please wait while we fetch your products</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Inventory & QR Management</h1>
          <p className="text-muted-foreground mt-1">
            Manage products, stock levels, and QR codes (Centralized Data Server)
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={refreshProducts} disabled={refreshing}>
            <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
                <Button onClick={() => toast.info('Add Product functionality coming soon!')}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Product
                </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{products.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {products.reduce((acc, p) => acc + (p.price || 0) * ((p.stock?.shelf || 0) + (p.stock?.warehouse || 0)), 0).toLocaleString()}€
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Units in Stock</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStock}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              Stock Alerts
              {lowStockProducts.length > 0 && <AlertCircle className="h-4 w-4 text-destructive" />}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{lowStockProducts.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">QR Codes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{products.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs for Inventory and QR Management */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="inventory" onClick={(e) => {
            e.stopPropagation();
            console.log('Inventory tab clicked');
          }}>Inventory Management</TabsTrigger>
          <TabsTrigger value="qrcodes" onClick={(e) => {
            e.stopPropagation();
            console.log('QR Codes tab clicked');
          }}>QR Codes Catalog</TabsTrigger>
          <TabsTrigger value="scanner" onClick={(e) => {
            e.stopPropagation();
            console.log('Scanner tab clicked');
          }}>QR Scanner</TabsTrigger>
        </TabsList>

        {/* Inventory Management Tab */}
        <TabsContent value="inventory" className="space-y-6">
          {/* Search and Controls */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, barcode, or brand..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-2">
              <Button 
                variant={viewMode === 'list' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setViewMode('list')}
              >
                <List className="h-4 w-4" />
              </Button>
              <Button 
                variant={viewMode === 'grid' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setViewMode('grid')}
              >
                <Grid className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Products List/Grid */}
          {filteredProducts.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-12 text-muted-foreground">
                  <Package className="h-12 w-12 mx-auto mb-4 opacity-20" />
                  <p>No products in inventory</p>
                  <p className="text-sm mt-1">Start by adding products</p>
                </div>
              </CardContent>
            </Card>
          ) : viewMode === 'list' ? (
            <Card>
              <CardHeader>
                <CardTitle>Product List</CardTitle>
                <CardDescription>{filteredProducts.length} product(s) found</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {filteredProducts.map((product) => {
                    const status = getStockStatus(product);
                    return (
                      <div
                        key={product.id}
                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent transition-colors cursor-pointer"
                        onClick={() => handleProductClick(product)}
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <div>
                              <h3 className="font-semibold">{product.name}</h3>
                              <p className="text-sm text-muted-foreground">
                                {product.barcode} • {product.brand}
                              </p>
                            </div>
                            <Badge variant={status.variant}>{status.label}</Badge>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                            <span>📍 {product.position}</span>
                            <span>📦 Facing: {product.facing || 1}</span>
                            <span>💰 Price: {product.price || 0}€</span>
                            <span>🏢 {product.supplier?.split('(')[0] || product.supplier}</span>
                          </div>
                        </div>
                        <div className="text-right space-y-2">
                          <div>
                            <div className="text-sm text-muted-foreground">Shelf</div>
                            <div className="text-xl font-bold">{product.stock?.shelf || 0}</div>
                          </div>
                          <div>
                            <div className="text-sm text-muted-foreground">Warehouse</div>
                            <div className="text-lg font-semibold">{(product.stock?.warehouse || 0).toLocaleString()}</div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProducts.map((product) => {
                const status = getStockStatus(product);
                return (
                  <Card key={product.id} className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow">
                    <CardHeader onClick={() => handleProductClick(product)}>
                      <CardTitle className="text-lg line-clamp-2">{product.name}</CardTitle>
                      <CardDescription className="space-y-1">
                        <span className="font-mono text-xs block">{product.barcode}</span>
                        <span className="text-sm block">{product.brand}</span>
                      </CardDescription>
                    </CardHeader>
                    
                    <CardContent onClick={() => handleProductClick(product)} className="flex-1 space-y-3">
                      <div className="flex items-center justify-between">
                        <Badge variant={status.variant}>{status.label}</Badge>
                        <div className="text-xl font-bold">{product.price || 0}€</div>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        <div>📍 {product.position}</div>
                        <div>📦 Stock: {(product.stock?.shelf || 0) + (product.stock?.warehouse || 0)} units</div>
                      </div>
                    </CardContent>
                    
                    <CardFooter className="flex gap-2 pt-0">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownloadSingleQR(product.id, product.name);
                        }}
                        disabled={!qrCodes[product.id]}
                      >
                        <Download className="h-4 w-4" />
                        QR
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        className="flex-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleProductClick(product);
                        }}
                      >
                        <ExternalLink className="h-4 w-4" />
                        View
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

          {/* QR Codes Catalog Tab */}
        <TabsContent value="qrcodes" className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-semibold">QR Code Catalog</h2>
              <p className="text-muted-foreground">Generate and download QR codes for all products</p>
            </div>
            <Button onClick={handleDownloadAllQR} variant="outline">
              <Download className="mr-2 h-4 w-4" />
              Download All QR Codes
            </Button>
          </div>

          {/* SAFE GUARD: Check if products exist */}
          {filteredProducts.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-12 text-muted-foreground">
                  <QrCode className="h-12 w-12 mx-auto mb-4 opacity-20" />
                  <p>No products found matching your search.</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredProducts.map((product) => {
                // SAFE GUARD: Validate product data before rendering
                if (!product?.id || !product?.name) {
                  console.warn('Skipping invalid product:', product);
                  return null;
                }
                
                return (
                  <Card key={product.id} className="flex flex-col">
                    <CardHeader>
                      <CardTitle className="text-lg line-clamp-2">{product.name || 'Unknown Product'}</CardTitle>
                      <CardDescription className="space-y-1">
                        <span className="font-mono text-xs block">{product.barcode || 'No barcode'}</span>
                        <span className="text-sm block">{product.brand || 'No brand'}</span>
                      </CardDescription>
                    </CardHeader>
                    
                    <CardContent className="flex-1 flex flex-col items-center gap-4">
                      {qrCodes[product.id] ? (
                        <div className="bg-white p-4 rounded-lg border">
                          <img
                            src={qrCodes[product.id]}
                            alt={`QR Code for ${product.name || 'product'}`}
                            className="w-48 h-48"
                            onError={(e) => {
                              // SAFE GUARD: Handle broken images
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        </div>
                      ) : (
                        <div className="w-48 h-48 bg-muted animate-pulse rounded-lg flex items-center justify-center">
                          <span className="text-sm text-muted-foreground">Generating QR...</span>
                        </div>
                      )}
                      
                      <div className="text-center space-y-1">
                        <div className="text-2xl font-bold">€{(product.price || 0).toLocaleString()}</div>
                        <div className="text-sm text-muted-foreground">
                          Stock: {(product.stock?.shelf || 0) + (product.stock?.warehouse || 0)} units
                        </div>
                      </div>
                    </CardContent>

                    <CardFooter className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 gap-2"
                        onClick={() => handleDownloadSingleQR(product.id, product.name || 'product')}
                        disabled={!qrCodes[product.id]}
                      >
                        <Download className="h-4 w-4" />
                        Download QR
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        className="flex-1 gap-2"
                        onClick={() => handleProductClick(product)}
                      >
                        <ExternalLink className="h-4 w-4" />
                        View
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* QR Scanner Tab */}
        <TabsContent value="scanner" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Camera className="h-5 w-5" />
                QR Code Scanner
              </CardTitle>
              <CardDescription>
                Point your camera at a product QR code to view its details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Contrôles du scanner */}
              <div className="flex gap-2">
                <Button 
                  onClick={toggleScanner}
                  variant={scanning ? "destructive" : "default"}
                  className="flex-1 gap-2"
                >
                  {scanning ? (
                    <>
                      <Camera className="h-4 w-4" />
                      Stop Scanning
                    </>
                  ) : (
                    <>
                      <Camera className="h-4 w-4" />
                      Start Scanning
                    </>
                  )}
                </Button>
                
                {scanning && (
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      // Simuler une détection QR pour le débogage
                      const mockBarcode = "1234567890123";
                      setManualBarcode(mockBarcode);
                      handleManualBarcodeSubmit();
                    }}
                  >
                    Test Scan
                  </Button>
                )}
              </div>

              {scanError && (
                <div className="p-4 bg-destructive/10 border border-destructive rounded-lg">
                  <p className="text-destructive text-sm">{scanError}</p>
                  
                  {/* Alternative de saisie manuelle */}
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-blue-800 text-sm font-medium mb-2">
                      📝 Alternative: Saisie manuelle du code barre
                    </p>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Entrez le code barre manuellement"
                        value={manualBarcode}
                        onChange={(e) => setManualBarcode(e.target.value)}
                        className="flex-1"
                      />
                      <Button 
                        onClick={handleManualBarcodeSubmit}
                        disabled={!manualBarcode.trim()}
                      >
                        Rechercher
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
                <video
                  ref={videoRef}
                  className="w-full h-full object-cover"
                  playsInline
                  muted
                />
                <canvas ref={canvasRef} className="hidden" />
                
                {scanning && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="border-4 border-primary rounded-lg w-64 h-64 animate-pulse" />
                  </div>
                )}

                {!scanning && !scanError && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-white text-center">
                      <Camera className="h-16 w-16 mx-auto mb-4 opacity-50" />
                      <p>Click Start Scanning to begin</p>
                    </div>
                  </div>
                )}
              </div>

              {scanning && (
                <div className="p-4 bg-primary/10 border border-primary rounded-lg">
                  <p className="text-primary text-sm">
                    Camera is active. Position a QR code in the frame to scan.
                  </p>
                  <p className="text-primary text-xs mt-1">
                    💡 Tip: Ensure good lighting and steady camera for best results.
                  </p>
                </div>
              )}

              <div className="flex gap-2">
                {!scanning && !scanError && (
                  <Button onClick={startCamera} className="flex-1">
                    Start Scanning
                  </Button>
                )}
                {scanning && (
                  <Button onClick={stopCamera} variant="destructive" className="flex-1">
                    Stop Scanning
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Product Detail Dialog */}
      <Dialog open={!!selectedProduct} onOpenChange={(open) => !open && setSelectedProduct(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedProduct && (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl">{selectedProduct.name}</DialogTitle>
                <DialogDescription>
                  {selectedProduct.brand} • {selectedProduct.barcode}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6 mt-4">
                {/* QR Code Section */}
                <div className="flex flex-col items-center gap-4 p-6 bg-muted/50 rounded-lg">
                  {qrCodeUrl ? (
                    <>
                      <div className="bg-background p-4 rounded-lg border">
                        <img
                          src={qrCodeUrl}
                          alt={`QR Code for ${selectedProduct.name}`}
                          className="w-64 h-64"
                        />
                      </div>
                      <Button
                        variant="outline"
                        onClick={handleDownloadQR}
                        className="gap-2"
                      >
                        <Download className="h-4 w-4" />
                        Download QR Code
                      </Button>
                    </>
                  ) : (
                    <div className="w-64 h-64 bg-muted animate-pulse rounded-lg" />
                  )}
                </div>

                {/* Product Details */}
                <div className="grid md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Price & Stock</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Price:</span>
                        <span className="font-semibold">{selectedProduct.price || 0}€</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Shelf Stock:</span>
                        <span className="font-semibold">{selectedProduct.stock?.shelf || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Warehouse Stock:</span>
                        <span className="font-semibold">{selectedProduct.stock?.warehouse || 0}</span>
                      </div>
                      <div className="flex justify-between items-center pt-2 border-t">
                        <span className="text-muted-foreground">Status:</span>
                        <Badge variant={getStockStatus(selectedProduct).variant}>
                          {getStockStatus(selectedProduct).label}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Product Info</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Brand:</span>
                        <span className="font-semibold">{selectedProduct.brand}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Position:</span>
                        <span className="font-semibold">{selectedProduct.position}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Facing:</span>
                        <span className="font-semibold">{selectedProduct.facing || 1}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Supplier:</span>
                        <span className="font-semibold text-sm">{selectedProduct.supplier?.split('(')[0]?.trim() || selectedProduct.supplier}</span>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Description */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Description</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">
                      {selectedProduct.description || 'No description available for this product.'}
                    </p>
                  </CardContent>
                </Card>

                {/* Action Button */}
                <Button 
                  className="w-full" 
                  size="lg"
                  onClick={() => selectedProduct && handleReservation(selectedProduct)}
                  disabled={!selectedProduct || (selectedProduct.stock?.shelf || 0) === 0 || processingReservation}
                >
                  {processingReservation ? (
                    <RefreshCw className="mr-2 h-5 w-5 animate-spin" />
                  ) : (
                    <ShoppingCart className="mr-2 h-5 w-5" />
                  )}
                  {(selectedProduct?.stock?.shelf || 0) === 0 ? 'Out of Stock' : 
                   processingReservation ? 'Processing...' : 'Reserve / Buy Product'}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Inventory;