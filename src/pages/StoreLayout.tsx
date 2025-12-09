import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import GridStoreLayout from '@/components/GridStoreLayout';

const StoreLayout = () => {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Store Layout</h1>
        <p className="text-muted-foreground mt-1">
          Customizable 2D grid layout of Wareflow store (1500 m²)
        </p>
      </div>

      {/* Store Info */}
      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Aisles</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">6</div>
            <p className="text-xs text-muted-foreground">Customizable sections</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Grid Layout</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">8×12</div>
            <p className="text-xs text-muted-foreground">Fully customizable</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Store Area</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1500</div>
            <p className="text-xs text-muted-foreground">Square meters</p>
          </CardContent>
        </Card>
      </div>

      {/* Visual Layout */}
      <Card>
        <CardHeader>
          <CardTitle>Interactive Grid Layout</CardTitle>
          <CardDescription>
            Click "Edit Layout" to customize your store. Click on aisles to view inventory. Colors indicate stock levels. Use pathfinding to navigate between locations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <GridStoreLayout />
        </CardContent>
      </Card>
    </div>
  );
};

export default StoreLayout;
