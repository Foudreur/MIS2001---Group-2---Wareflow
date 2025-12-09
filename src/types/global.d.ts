// Global type definitions to resolve Product interface conflicts
declare global {
  // Override any conflicting Product interface definitions
  interface Product {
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
      back: number;
      warehouse: number;
    };
    other_details: string;
    facing: number;
  }
}

export {};