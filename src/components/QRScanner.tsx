import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Camera, Scan, Nfc } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface QRScannerProps {
  onScan: (code: string, type: 'qr' | 'rfid') => void;
  mode?: 'qr' | 'rfid' | 'both';
}

export function QRScanner({ onScan, mode = 'both' }: QRScannerProps) {
  const [manualInput, setManualInput] = useState('');
  const [scanType, setScanType] = useState<'qr' | 'rfid'>('qr');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Focus input on mount
    inputRef.current?.focus();
  }, []);

  const handleManualScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualInput.trim()) {
      onScan(manualInput.trim(), scanType);
      setManualInput('');
      inputRef.current?.focus();
    }
  };

  const handleRFIDScan = () => {
    // Simulate RFID scan - in production this would interface with RFID reader
    toast({
      title: "RFID Scanner Ready",
      description: "Please tap RFID tag on reader",
    });
    
    // Simulate RFID read after 1 second
    setTimeout(() => {
      const mockRFID = `RFID${Math.floor(Math.random() * 1000000).toString().padStart(8, '0')}`;
      onScan(mockRFID, 'rfid');
      toast({
        title: "RFID Tag Scanned",
        description: mockRFID,
      });
    }, 1000);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {(mode === 'qr' || mode === 'both') && (
          <Button
            variant={scanType === 'qr' ? 'default' : 'outline'}
            onClick={() => setScanType('qr')}
            className="flex-1"
          >
            <Camera className="mr-2 h-4 w-4" />
            QR Code
          </Button>
        )}
        {(mode === 'rfid' || mode === 'both') && (
          <Button
            variant={scanType === 'rfid' ? 'default' : 'outline'}
            onClick={() => setScanType('rfid')}
            className="flex-1"
          >
            <Nfc className="mr-2 h-4 w-4" />
            RFID
          </Button>
        )}
      </div>

      {scanType === 'qr' ? (
        <form onSubmit={handleManualScan} className="space-y-2">
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              type="text"
              placeholder="Scan or enter QR code..."
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              className="flex-1"
            />
            <Button type="submit">
              <Scan className="h-4 w-4" />
            </Button>
          </div>
        </form>
      ) : (
        <Button onClick={handleRFIDScan} className="w-full" size="lg">
          <Nfc className="mr-2 h-4 w-4" />
          Scan RFID Tag
        </Button>
      )}

      <p className="text-sm text-muted-foreground text-center">
        {scanType === 'qr' 
          ? 'Scan QR code with camera or enter code manually' 
          : 'Tap RFID tag on reader to scan'}
      </p>
    </div>
  );
}
