import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';

interface GridCell {
  id: string;
  row: number;
  col: number;
  type: 'aisle' | 'corridor' | 'entrance' | 'exit' | 'checkout' | 'service' | 'storage' | 'empty';
  label?: string;
  category?: string;
  color?: string;
}

interface LayoutConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedCells: Set<string>;
  onApply: (cells: GridCell[]) => void;
}

export default function LayoutConfigDialog({
  open,
  onOpenChange,
  selectedCells,
  onApply,
}: LayoutConfigDialogProps) {
  const [type, setType] = useState<GridCell['type']>('aisle');
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState('');
  const [color, setColor] = useState('#60a5fa');

  const handleApply = () => {
    if (selectedCells.size === 0) {
      toast.error('No cells selected');
      return;
    }

    if (type === 'aisle' && !category) {
      toast.error('Please enter a category for the aisle');
      return;
    }

    const cells: GridCell[] = Array.from(selectedCells).map((cellId) => {
      const [row, col] = cellId.split('-').map(Number);
      return {
        id: cellId,
        row,
        col,
        type,
        label: label || `${type.charAt(0).toUpperCase()}${type.slice(1)}`,
        category: type === 'aisle' ? category : undefined,
        color: type === 'aisle' ? color : undefined,
      };
    });

    onApply(cells);
    toast.success(`Applied configuration to ${cells.length} cells`);
    onOpenChange(false);
    
    // Reset form
    setLabel('');
    setCategory('');
    setColor('#60a5fa');
  };

  const categories = [
    'Smartphones',
    'TV',
    'Audio',
    'Computers',
    'Appliances',
    'Accessories',
    'Gaming',
    'Smart Home',
    'Wearables',
    'Photography',
    'Office Supplies',
    'Furniture',
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Configure Selected Cells</DialogTitle>
          <DialogDescription>
            Configure {selectedCells.size} selected cell(s). All selected cells will receive the same configuration.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="type">Cell Type</Label>
            <Select value={type} onValueChange={(value) => setType(value as GridCell['type'])}>
              <SelectTrigger id="type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="aisle">🏪 Aisle</SelectItem>
                <SelectItem value="corridor">🚶 Corridor</SelectItem>
                <SelectItem value="entrance">🚪 Entrance</SelectItem>
                <SelectItem value="exit">🔚 Exit</SelectItem>
                <SelectItem value="checkout">💳 Checkout</SelectItem>
                <SelectItem value="service">🛎️ Service</SelectItem>
                <SelectItem value="storage">📦 Storage</SelectItem>
                <SelectItem value="empty">⬜ Empty Space</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="label">Label</Label>
            <Input
              id="label"
              placeholder={`e.g., ${type === 'aisle' ? 'Aisle A - Electronics' : type.charAt(0).toUpperCase() + type.slice(1)}`}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </div>

          {type === 'aisle' && (
            <>
              <div className="space-y-2">
                <Label htmlFor="category">Category (Required for Aisles)</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger id="category">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  placeholder="Or enter custom category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-2"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="color">Color</Label>
                <div className="flex gap-2 items-center">
                  <Input
                    id="color"
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-20 h-10"
                  />
                  <Input
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="#60a5fa"
                    className="flex-1"
                  />
                </div>
              </div>
            </>
          )}

          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-medium mb-2">Preview</h4>
            <div
              className="border-2 rounded p-4 text-center font-medium"
              style={{
                backgroundColor: type === 'aisle' ? `${color}40` : undefined,
                borderColor: type === 'aisle' ? color : undefined,
              }}
            >
              {label || `${type.charAt(0).toUpperCase()}${type.slice(1)}`}
              {type === 'aisle' && category && (
                <div className="text-sm text-muted-foreground mt-1">{category}</div>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleApply}>
            Apply to {selectedCells.size} Cell(s)
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
