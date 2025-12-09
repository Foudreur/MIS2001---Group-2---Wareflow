import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import QRCode from "qrcode";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Download, Package, ShoppingCart, Tag } from "lucide-react";
import { useProducts } from "@/hooks/useDatabase";
import { toast } from "sonner";

// Define local product interface to match the actual data structure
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
}

const BASE_URL = window.location.origin;

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const rawProducts = useProducts() || [];
  const [qrCode, setQrCode] = useState<string>("");

  // Map API products to LocalProduct interface
  const mapApiProductToLocal = (apiProduct: any): LocalProduct | null => {
    if (!apiProduct) return null;
    
    try {
      // Check if it's already in the correct format
      if (apiProduct.name && apiProduct.brand) {
        return apiProduct as LocalProduct;
      }
      
      // Map French keys to English keys if needed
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
        facing: apiProduct.facing || 1
      };
      
      if (!mappedProduct.id || !mappedProduct.name) {
        return null;
      }
      
      return mappedProduct;
    } catch (error) {
      console.error('Error mapping API product:', error, apiProduct);
      return null;
    }
  };

  const products = rawProducts.map(product => mapApiProductToLocal(product)).filter(Boolean) as LocalProduct[];
  const product = products.find((p) => p.id === Number(id));

  useEffect(() => {
    if (product) {
      const generateQRCode = async () => {
        try {
          const productUrl = `${BASE_URL}/product/${product.id}`;
          const qrDataUrl = await QRCode.toDataURL(productUrl, {
            width: 500,
            margin: 2,
            errorCorrectionLevel: "H",
            color: {
              dark: "#000000",
              light: "#FFFFFF",
            },
          });
          setQrCode(qrDataUrl);
        } catch (error) {
          console.error("Error generating QR code:", error);
        }
      };

      generateQRCode();
    }
  }, [product]);

  const handleDownloadQR = () => {
    if (!qrCode || !product) return;

    try {
      const link = document.createElement("a");
      link.href = qrCode;
      link.download = `qr-${product.name.replace(/\s+/g, "-").toLowerCase()}.png`;
      document.body.appendChild(link);
      link.click();
      
      // Use setTimeout to ensure the click event is processed before removal
      setTimeout(() => {
        if (link.parentNode) {
          document.body.removeChild(link);
        }
      }, 100);
      
      toast.success("QR code downloaded successfully");
    } catch (error) {
      toast.error("Failed to download QR code");
    }
  };

  const handleReserve = () => {
    toast.info("Reserve/Buy functionality coming soon!");
  };

  if (!product) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="py-12 text-center">
            <Package className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-2xl font-bold mb-2">Product Not Found</h2>
            <p className="text-muted-foreground mb-6">
              The product you're looking for doesn't exist or has been removed.
            </p>
            <Button onClick={() => navigate("/products")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Catalog
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // SAFE GUARD: Handle NaN and undefined values
  const shelfStock = Number(product.stock?.shelf) || 0;
  const warehouseStock = Number(product.stock?.warehouse) || 0;
  const totalStock = shelfStock + warehouseStock;
  const stockStatus = totalStock > 20 ? "In Stock" : totalStock > 0 ? "Low Stock" : "Out of Stock";
  const stockVariant = totalStock > 20 ? "default" : totalStock > 0 ? "secondary" : "destructive";

  return (
    <div className="container mx-auto p-6 space-y-6">
      <Button variant="ghost" onClick={() => navigate(-1)} className="gap-2">
        <ArrowLeft className="h-4 w-4" />
        Back
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column - Product Image and QR */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Product QR Code</CardTitle>
              <CardDescription>
                Scan this code to view product details on any device
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              {qrCode ? (
                <div className="bg-white p-6 rounded-lg border">
                  <img
                    src={qrCode}
                    alt={`QR Code for ${product.name}`}
                    className="w-full max-w-md"
                  />
                </div>
              ) : (
                <div className="w-full max-w-md aspect-square bg-muted animate-pulse rounded-lg" />
              )}
              <Button
                onClick={handleDownloadQR}
                disabled={!qrCode}
                className="w-full gap-2"
                variant="outline"
              >
                <Download className="h-4 w-4" />
                Download QR Code
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Product Details */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <CardTitle className="text-3xl">{product.name}</CardTitle>
                  <CardDescription className="text-base">
                    {product.brand}
                  </CardDescription>
                </div>
                <Badge variant={stockVariant} className="text-sm">
                  {stockStatus}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold">€{Number(product.price) || 0}</span>
                  <span className="text-muted-foreground">/ unit</span>
                </div>

              <Separator />

              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">Description</h3>
                  <p className="text-muted-foreground">{product.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                      <h4 className="text-sm font-semibold mb-1 flex items-center gap-2">
                        <Tag className="h-4 w-4" />
                        SKU / Barcode
                      </h4>
                      <p className="font-mono text-sm">{product.barcode}</p>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-semibold mb-1 flex items-center gap-2">
                      <Package className="h-4 w-4" />
                      Dimensions
                    </h4>
                    <p className="text-sm">{product.dimensions} cm</p>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-semibold mb-1">Stock Level</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="bg-muted p-3 rounded-lg">
                      <div className="text-muted-foreground">On Shelf</div>
                      <div className="text-2xl font-bold">{shelfStock}</div>
                    </div>
                    <div className="bg-muted p-3 rounded-lg">
                      <div className="text-muted-foreground">In Warehouse</div>
                      <div className="text-2xl font-bold">{warehouseStock}</div>
                    </div>
                  </div>
                  <div className="mt-2 text-sm text-muted-foreground">
                    Total: {totalStock} units available
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-semibold mb-1">Category</h4>
                  <Badge variant="outline">{product.brand}</Badge>
                </div>

                <div>
                  <h4 className="text-sm font-semibold mb-1">Supplier</h4>
                  <p className="text-sm text-muted-foreground">{product.supplier}</p>
                </div>

                <div>
                  <h4 className="text-sm font-semibold mb-1">Location</h4>
                  <p className="text-sm text-muted-foreground">{product.position}</p>
                </div>

                {product.other_details && (
                  <div>
                    <h4 className="text-sm font-semibold mb-1">Additional Details</h4>
                    <p className="text-sm text-muted-foreground">{product.other_details}</p>
                  </div>
                )}
              </div>

              <Separator />

              <Button
                onClick={handleReserve}
                size="lg"
                className="w-full gap-2"
                disabled={totalStock === 0}
              >
                <ShoppingCart className="h-4 w-4" />
                {totalStock > 0 ? "Reserve / Buy Product" : "Out of Stock"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
