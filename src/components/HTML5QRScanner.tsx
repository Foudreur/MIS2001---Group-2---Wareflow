import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Camera, Scan, CheckCircle2, XCircle } from 'lucide-react';
import { Html5Qrcode, Html5QrcodeScanner } from 'html5-qrcode';

interface HTML5QRScannerProps {
  onScan: (code: string) => void;
  onError?: (error: string) => void;
  title?: string;
  description?: string;
}

export function HTML5QRScanner({ 
  onScan, 
  onError, 
  title = "QR Code Scanner", 
  description = "Position a QR code within the frame to scan it" 
}: HTML5QRScannerProps) {
  const scannerRef = useRef<HTMLDivElement>(null);
  const scannerInstanceRef = useRef<Html5Qrcode | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string>('');
  const [lastScanned, setLastScanned] = useState<string>('');

  // Simple and safe cleanup
  const cleanupScanner = async () => {
    if (scannerInstanceRef.current && scannerInstanceRef.current.isScanning) {
      try {
        await scannerInstanceRef.current.stop();
      } catch (err) {
        console.log('Stop scanner error (normal):', err);
      } finally {
        scannerInstanceRef.current = null;
      }
    }
  };

  // Lifecycle management - simplified
  useEffect(() => {
    return () => {
      cleanupScanner();
    };
  }, []);

  const startScanner = async () => {
    try {
      setError('');
      
      // Clean up first
      await cleanupScanner();

      // Check that the container exists and is in DOM
      if (!scannerRef.current) {
        throw new Error('Scanner container not found');
      }

      // Wait for container to be fully rendered
      await new Promise(resolve => setTimeout(resolve, 100));

      // Check camera permissions and environment with better detection
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera API not supported in this browser. Please use Chrome, Firefox, or Edge.');
      }

      // Enhanced HTTPS/localhost check with fallbacks
      const isSecureContext = window.isSecureContext || 
        window.location.protocol === 'https:' || 
        window.location.hostname === 'localhost' || 
        window.location.hostname === '127.0.0.1' ||
        window.location.hostname === '0.0.0.0' ||
        /^192\.168\./.test(window.location.hostname) ||
        /^10\./.test(window.location.hostname) ||
        /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(window.location.hostname);
      
      if (!isSecureContext) {
        console.warn('Camera access may require HTTPS. Trying anyway...');
        // Continue instead of throwing error - some browsers allow HTTP on local networks
      }

      // Create scanner instance
      scannerInstanceRef.current = new Html5Qrcode("qr-scanner");

      // Explicit camera configuration
      const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.7777777778,
        disableFlip: false
      };

      // Start camera with improved error handling and fallbacks
      try {
        await scannerInstanceRef.current.start(
          { facingMode: "environment" }, // Use rear camera
          config,
          (decodedText: string) => {
            handleScanSuccess(decodedText);
          },
          (errorMessage: string) => {
            // Ignore normal scan errors
            if (errorMessage.includes('No MultiFormat Readers') || 
                errorMessage.includes('NotFoundException')) {
              return;
            }
            console.log('Scan error:', errorMessage);
            
            // Handle camera-specific errors
            if (errorMessage.includes('camera') || errorMessage.includes('permission')) {
              setError('Camera access denied or unavailable');
              setScanning(false);
            }
          }
        );
      } catch (startError) {
        console.error("Camera failed to start with rear camera:", startError);
        
        // Try with user camera (front camera) as fallback
        try {
          await scannerInstanceRef.current.start(
            { facingMode: "user" }, // Use front camera
            config,
            (decodedText: string) => {
              handleScanSuccess(decodedText);
            },
            (errorMessage: string) => {
              // Ignore normal scan errors
              if (errorMessage.includes('No MultiFormat Readers') || 
                  errorMessage.includes('NotFoundException')) {
                return;
              }
              console.log('Scan error (front camera):', errorMessage);
            }
          );
        } catch (fallbackError) {
          console.error("Camera failed to start with front camera:", fallbackError);
          throw new Error("Camera error: " + fallbackError);
        }
      }

      setScanning(true);
    } catch (err) {
      console.error('Scanner startup error:', err);
      const errorMsg = err instanceof Error ? err.message : 'Failed to start scanner';
      
      // Provide user-friendly error messages
      if (errorMsg.includes('HTTPS') || errorMsg.includes('secure context')) {
        setError(`Security Error: ${errorMsg}. Please use HTTPS or localhost.`);
      } else if (errorMsg.includes('permission') || errorMsg.includes('denied')) {
        setError('Camera access denied or unavailable');
      } else if (errorMsg.includes('not supported')) {
        setError('Camera not supported in this browser. Try using Chrome, Firefox, or Edge.');
      } else if (errorMsg.includes('No camera')) {
        setError('No camera found. Please check if your device has a camera.');
      } else {
        setError(`Camera Error: ${errorMsg}`);
      }
      
      setScanning(false);
      onError?.(errorMsg);
    }
  };

  const stopScanner = async () => {
    try {
      await cleanupScanner();
      setScanning(false);
    } catch (err) {
      console.log('Stop scanner error:', err);
    }
  };

  const handleScanSuccess = (decodedText: string) => {
    // Avoid repeated scans of the same code
    if (decodedText === lastScanned) {
      return;
    }

    setLastScanned(decodedText);
    
    // Play confirmation sound
    playScanSound();
    
    onScan(decodedText);

    // Reset after 2 seconds
    setTimeout(() => {
      setLastScanned('');
    }, 2000);
  };

  const playScanSound = () => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 800;
      gainNode.gain.value = 0.1;
      
      oscillator.start();
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.1);
      oscillator.stop(audioContext.currentTime + 0.1);
    } catch (err) {
      console.log('Audio error:', err);
    }
  };

  const restartScanner = async () => {
    await stopScanner();
    setTimeout(() => {
      startScanner();
    }, 1000);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Camera className="h-5 w-5" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <XCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Force re-mount with unique key to prevent DOM conflicts */}
        <div key={scanning ? "scanner-active" : "scanner-idle"}>
          <div 
            ref={scannerRef}
            id="qr-scanner"
            className="relative bg-black rounded-lg overflow-hidden aspect-video min-h-[300px] w-full flex items-center justify-center"
          >
            {!scanning && !error && (
              <div className="text-white text-center p-4">
                <Camera className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium">Ready to scan</p>
                <p className="text-sm opacity-75 mt-2">Click "Start Scanner" to activate camera</p>
              </div>
            )}
            {scanning && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="border-4 border-green-500 rounded-lg w-64 h-64 animate-pulse" />
              </div>
            )}
          </div>
        </div>

        {scanning && (
          <Alert>
            <CheckCircle2 className="h-4 w-4" />
            <AlertDescription>
              Scanner active. Position a QR code or barcode within the frame.
            </AlertDescription>
          </Alert>
        )}

        <div className="flex gap-2">
          {!scanning && !error && (
            <Button onClick={startScanner} className="flex-1">
              <Scan className="h-4 w-4 mr-2" />
              Start Scanner
            </Button>
          )}
          {scanning && (
            <Button onClick={stopScanner} variant="outline" className="flex-1">
              Stop Scanner
            </Button>
          )}
          {error && (
            <Button onClick={restartScanner} className="flex-1">
              Try Again
            </Button>
          )}
        </div>

        <div className="text-sm text-muted-foreground space-y-1">
          <p>• Supports QR codes and barcodes</p>
          <p>• Uses rear camera by default</p>
          <p>• Confirmation sound on detection</p>
        </div>
      </CardContent>
    </Card>
  );
}