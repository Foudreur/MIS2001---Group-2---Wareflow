import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Product } from '@/data/products';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
}

export const ProductModal = ({ product, onClose }: ProductModalProps) => {
  if (!product) return null;

  return (
    <Dialog open={!!product} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Product Details</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold">{product.name}</h3>
              <p className="text-muted-foreground">{product.brand}</p>
            </div>

            <div className="space-y-2">
              <div>
                <span className="font-medium">Barcode: </span>
                <span>{product.barcode}</span>
              </div>
              <div>
                <span className="font-medium">Position: </span>
                <span>{product.position}</span>
              </div>
              <div>
                <span className="font-medium">Facing: </span>
                <span>{product.facing}</span>
              </div>
            </div>

            <div className="space-y-2">
              <div>
                <span className="font-medium">Price: </span>
                <span>{product.price}€</span>
              </div>
              <div>
                <span className="font-medium">Supplier: </span>
                <span>{product.supplier}</span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-secondary p-4 rounded-lg">
                <h4 className="font-medium text-sm">Shelf Stock</h4>
                <p className="text-2xl font-bold">{product.stock.shelf}</p>
              </div>
              <div className="bg-secondary p-4 rounded-lg">
                <h4 className="font-medium text-sm">Back Stock</h4>
                <p className="text-2xl font-bold">{product.stock.back}</p>
              </div>
            </div>

            <div className="bg-secondary p-4 rounded-lg">
              <h4 className="font-medium text-sm mb-2">Last Update</h4>
              <p className="text-sm">
                Date not available
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};