import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, Camera, CheckCircle2, XCircle, Upload } from "lucide-react";
import { toast } from "sonner";

export default function QRCameraScan() {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string>("");
  const [lastScanned, setLastScanned] = useState<string>("");
  const [mountKey, setMountKey] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Strict Mode Guard: Prevent starting scanner if already unmounted
    let ignore = false;
    let scanner: Html5Qrcode | null = null;
    // let abortController: AbortController | null = null; // Not currently used

    const initializeScanner = async () => {
      if (ignore) return;

      try {
        // Create unique container ID for this instance
        const containerId = `qr-scanner-${Date.now()}`;
        
        // Empty Container Pattern: Use a plain empty div
        if (containerRef.current) {
          containerRef.current.innerHTML = '';
          const container = document.createElement('div');
          container.id = containerId;
          container.className = 'w-full h-full';
          containerRef.current.appendChild(container);
        }

        // Initialize scanner with the empty container
        scanner = new Html5Qrcode(containerId);
        scannerRef.current = scanner;

        const config = {
          fps: 10, // Optimal scanning frequency - not too fast, not too slow
          qrbox: { 
            width: 300, 
            height: 300 // Larger area for better detection
          },
          aspectRatio: 1.7777777778,
          // Enable experimental features for better detection
          experimentalFeatures: {
            useBarCodeDetectorIfSupported: true // Use browser's native Barcode API
          },
          videoConstraints: {
            facingMode: "environment" // High-quality rear camera
          }
        };

        // Start scanner with proper error handling
        await scanner.start(
          config.videoConstraints,
          config,
          (decodedText: string) => {
            if (!ignore) {
              console.log("✅ QR Code detected:", decodedText);
              handleQRCodeDetected(decodedText);
            }
          },
          (errorMessage: string) => {
            if (!ignore) {
              console.log("❌ QR Code scan error:", errorMessage);
              if (errorMessage.includes('camera') || errorMessage.includes('permission')) {
                setError('Camera access denied or unavailable');
                setScanning(false);
              }
            }
          }
        ).then(() => {
          // Debug: Check canvas dimensions after scanner starts
          if (containerRef.current) {
            const canvas = containerRef.current.querySelector('canvas') as HTMLCanvasElement;
            const video = containerRef.current.querySelector('video') as HTMLVideoElement;
            
            if (canvas && video) {
              console.log("🎯 Canvas dimensions:", canvas.width, "x", canvas.height);
              console.log("🎯 Video dimensions:", video.videoWidth, "x", video.videoHeight);
              
              // Ensure canvas matches video dimensions exactly
              if (canvas.width !== video.videoWidth) {
                canvas.width = video.videoWidth;
                console.log("🔄 Adjusted canvas width to match video");
              }
              if (canvas.height !== video.videoHeight) {
                canvas.height = video.videoHeight;
                console.log("🔄 Adjusted canvas height to match video");
              }
            }
          }
        });

        if (!ignore) {
          setScanning(true);
          setError("");
        }

      } catch (err) {
        if (!ignore) {
          console.log("Scanner initialization failed:", err);
          setError(`Scanner error: ${err instanceof Error ? err.message : 'Unknown error'}`);
          setScanning(false);
        }
      }
    };

    initializeScanner();

    // Safe Cleanup: Isolate DOM operations completely
    return () => {
      ignore = true; // Strict Mode Guard
      
      const cleanup = async () => {
        // Stop camera stream tracks first (Abort Controller safety)
        try {
          if (containerRef.current) {
            const videoElement = containerRef.current.querySelector('video') as HTMLVideoElement;
            if (videoElement?.srcObject) {
              const stream = videoElement.srcObject as MediaStream;
              const tracks = stream.getTracks();
              tracks.forEach(track => {
                track.stop();
                stream.removeTrack(track);
              });
            }
          }
        } catch (e) {
          console.warn("Stream cleanup warning:", e);
        }

        // Safe scanner cleanup with try/catch
        if (scanner) {
          try {
            if (scanner.isScanning) {
              await scanner.stop().catch(() => {});
            }
            // Don't call .clear() - let React handle the DOM
          } catch (e) {
            // Suppress all cleanup errors
            console.log("Cleanup completed (errors suppressed)");
          }
          scannerRef.current = null;
        }

        // Clean up the container
        if (containerRef.current) {
          containerRef.current.innerHTML = '';
        }
      };

      cleanup().catch(() => {});
    };
  }, [mountKey]);

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        // Stop scanning first
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop().catch(err => {
            // Handle AbortError gracefully - it's expected when stopping camera
            if (err.name === 'AbortError' || err.message.includes('play() request was interrupted')) {
              console.log("Camera stopped successfully (play() interruption is expected)");
            } else {
              console.warn("Error stopping scanner:", err);
            }
          });
        }
        
        // Wait a brief moment to ensure scanner is fully stopped
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Don't call .clear() - let React handle the DOM
      } catch (err) {
        console.warn("Error during camera cleanup:", err);
      } finally {
        scannerRef.current = null;
        setScanning(false);
      }
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    console.log("📸 File selected for QR scanning:", file.name, file.type, file.size);

    // Use html5-qrcode to scan from file with temporary container
    const tempContainerId = `qr-temp-${Date.now()}`;
    
    // Create temporary container for file scanning
    if (containerRef.current) {
      containerRef.current.innerHTML = '';
      const tempContainer = document.createElement('div');
      tempContainer.id = tempContainerId;
      tempContainer.style.display = 'none';
      containerRef.current.appendChild(tempContainer);
    }

    const html5QrCode = new Html5Qrcode(tempContainerId);
    
    html5QrCode.scanFile(file, true)
      .then((decodedText: string) => {
        console.log("✅ QR Code detected from image:", decodedText);
        handleQRCodeDetected(decodedText);
      })
      .catch((err: any) => {
        console.error("❌ QR Code scan from file failed:", err);
        toast.error("Failed to scan QR code from image. Please try a clearer image.");
      })
      .finally(() => {
        // Clean up temporary container
        const tempContainer = document.getElementById(tempContainerId);
        if (tempContainer && tempContainer.parentNode) {
          tempContainer.parentNode.removeChild(tempContainer);
        }
      });
  };

  const handleQRCodeDetected = (data: string) => {
    console.log("QR Code detected - raw data:", data);
    
    if (data === lastScanned) {
      console.log("Same QR code as last scan, ignoring...");
      return;
    }

    setLastScanned(data);
    
    let redirectUrl: string | null = null;
    let productId: string | null = null;
    
    // Log raw data analysis for debugging
    console.log("=== RAW DATA ANALYSIS ===");
    console.log("📝 Full data:", data);
    console.log("📝 Data length:", data.length);
    console.log("📝 Starts with http:", data.startsWith("http"));
    console.log("📝 Contains 'product':", data.toLowerCase().includes("product"));
    console.log("📝 Contains 'PROD':", data.includes("PROD"));
    console.log("📝 Contains numbers only:", /^\d+$/.test(data));
    console.log("📝 Contains JSON:", data.trim().startsWith("{") && data.trim().endsWith("}"));
    
    // 1. Check if it's a direct URL (starts with http)
    if (data.startsWith("http")) {
      console.log("🔗 Detected URL format, attempting direct redirection");
      
      try {
        const url = new URL(data);
        console.log("✅ Valid URL parsed:", url.toString());
        
        // Check if it's a product URL in our system
        const productMatch = url.pathname.match(/\/product\/(\d+)/);
        if (productMatch) {
          productId = productMatch[1];
          console.log("🎯 Product ID from path:", productId);
          redirectUrl = `/product/${productId}`;
        } else {
          // Direct URL redirection
          console.log("🌐 Direct URL redirection to:", url.toString());
          toast.success("QR Code detected! Redirecting...");
          stopCamera();
          window.location.href = url.toString();
          return;
        }
      } catch (err) {
        console.log("❌ Invalid URL format, trying other parsing methods");
      }
    }
    
    // 2. Try parsing as simple product ID (just numbers)
    if (!productId) {
      const productIdMatch = data.match(/^(\d+)$/);
      if (productIdMatch) {
        productId = productIdMatch[1];
        console.log("🔢 Product ID from plain numbers:", productId);
        redirectUrl = `/product/${productId}`;
      }
    }
    
    // 3. Try parsing as PROD-123 format
    if (!productId) {
      const prodMatch = data.match(/PROD[-_]?(\d+)/i);
      if (prodMatch) {
        productId = prodMatch[1];
        console.log("🏷️ Product ID from PROD format:", productId);
        redirectUrl = `/product/${productId}`;
      }
    }
    
    // 4. Try extracting numbers from any string
    if (!productId) {
      const numberMatch = data.match(/(\d+)/);
      if (numberMatch) {
        productId = numberMatch[1];
        console.log("🔍 Extracted numbers from text:", productId);
        redirectUrl = `/product/${productId}`;
      }
    }
    
    // 5. Try parsing JSON if it looks like JSON
    if (!productId && data.trim().startsWith("{") && data.trim().endsWith("}")) {
      try {
        const jsonData = JSON.parse(data);
        console.log("📄 JSON data parsed:", jsonData);
        
        // Look for common product ID fields
        if (jsonData.productId || jsonData.product_id || jsonData.id) {
          productId = jsonData.productId || jsonData.product_id || jsonData.id;
          console.log("📦 Product ID from JSON:", productId);
          redirectUrl = `/product/${productId}`;
        }
      } catch (err) {
        console.log("❌ Invalid JSON format");
      }
    }

    if (redirectUrl) {
      console.log("✅ Valid data found, redirecting to:", redirectUrl);
      toast.success("QR Code detected! Redirecting to product...");
      stopCamera();
      navigate(redirectUrl);
    } else {
      console.log("❌ QR code doesn't contain recognizable data format");
      console.log("📊 Data analysis complete - no valid patterns found");
      toast.error("QR code doesn't contain recognizable data. Please try a different QR code.");
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <Button variant="ghost" onClick={() => navigate(-1)} className="gap-2">
        <ArrowLeft className="h-4 w-4" />
        Back
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            QR Code Scanner
          </CardTitle>
          <CardDescription>
            Scan QR codes using your camera or upload a clear photo
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <XCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Camera Scanner */}
          <div className="space-y-4">
            <div key={mountKey}>
              <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
                {/* Empty Container Pattern: Plain empty div with NO children */}
                <div ref={containerRef} className="w-full h-full"></div>
                
                {/* UI overlay that doesn't interfere with React's DOM */}
                {!scanning && !error && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="text-white text-center">
                      <Camera className="h-16 w-16 mx-auto mb-4 opacity-50" />
                      <p>Camera ready - scanning will start automatically</p>
                    </div>
                  </div>
                )}
                
                {scanning && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="border-4 border-primary rounded-lg w-64 h-64 animate-pulse" />
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              {error && (
                <Button onClick={() => setMountKey(prev => prev + 1)} className="flex-1">
                  <Camera className="h-4 w-4 mr-2" />
                  Retry Camera
                </Button>
              )}
              {scanning && (
                <Button onClick={stopCamera} variant="destructive" className="flex-1">
                  Stop Camera
                </Button>
              )}
            </div>
          </div>

          {/* File Upload Fallback */}
          <div className="space-y-4">
            <div className="text-center text-muted-foreground">
              <div className="flex items-center justify-center gap-2 mb-2">
                <div className="h-px bg-border flex-1"></div>
                <span className="text-sm">OR</span>
                <div className="h-px bg-border flex-1"></div>
              </div>
              <p className="text-sm">Upload a clear photo if camera scanning doesn't work</p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            
            <Button 
              onClick={() => fileInputRef.current?.click()}
              variant="outline"
              className="w-full"
            >
              <Upload className="h-4 w-4 mr-2" />
              Upload Image
            </Button>
          </div>

          {scanning && (
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>
                Camera is active. Position a QR code in the frame to scan.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
