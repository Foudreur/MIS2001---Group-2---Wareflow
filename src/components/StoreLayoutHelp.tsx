import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { HelpCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function StoreLayoutHelp() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <HelpCircle className="w-4 h-4 mr-2" />
          Help
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Store Layout Grid - User Guide</DialogTitle>
          <DialogDescription>
            Learn how to customize your store layout using the interactive grid system
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Quick Start */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold text-lg mb-3">🚀 Quick Start</h3>
              <ol className="space-y-2 list-decimal list-inside">
                <li className="text-sm">Click <strong>"Edit Layout"</strong> to enter edit mode</li>
                <li className="text-sm">Select cells by clicking on them (they'll turn blue with a ring)</li>
                <li className="text-sm">Choose a cell type from the toolbar (Aisle, Corridor, etc.)</li>
                <li className="text-sm">Click <strong>"Apply"</strong> to assign the type to selected cells</li>
                <li className="text-sm">Click <strong>"Save"</strong> to save your changes</li>
              </ol>
            </CardContent>
          </Card>

          {/* Cell Types */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold text-lg mb-3">🏪 Cell Types Explained</h3>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="text-2xl">🏪</div>
                  <div>
                    <strong>Aisle</strong> - Product display areas. Shows real-time stock levels (green/yellow/red).
                    Click on aisles to view inventory filtered by category.
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="text-2xl">🚶</div>
                  <div>
                    <strong>Corridor</strong> - Walking paths for customers between aisles.
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="text-2xl">🚪</div>
                  <div>
                    <strong>Entrance</strong> - Main entry points for customers.
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="text-2xl">🔚</div>
                  <div>
                    <strong>Exit</strong> - Customer exit points.
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="text-2xl">💳</div>
                  <div>
                    <strong>Checkout</strong> - Cashier and payment areas.
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="text-2xl">🛎️</div>
                  <div>
                    <strong>Service</strong> - Customer service desk and support areas.
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="text-2xl">📦</div>
                  <div>
                    <strong>Storage</strong> - Backroom storage and inventory areas.
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Advanced Features */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold text-lg mb-3">⚙️ Advanced Configuration</h3>
              <div className="space-y-3 text-sm">
                <p>
                  <strong>Custom Labels:</strong> Use the "Advanced" button to add custom labels to your cells.
                </p>
                <p>
                  <strong>Category Assignment:</strong> For aisles, assign categories (like "Smartphones", "TV") 
                  to link them with your inventory system.
                </p>
                <p>
                  <strong>Color Coding:</strong> Customize aisle colors for better visual organization.
                </p>
                <p>
                  <strong>Grid Size:</strong> Adjust the grid dimensions (rows × columns) to match your store size.
                  Typical stores use 8×12, but you can go up to 20×20.
                </p>
                <p>
                  <strong>Multi-Select:</strong> Click multiple cells to configure them all at once.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Stock Level Indicators */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold text-lg mb-3">📊 Stock Level Indicators</h3>
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-200 dark:bg-green-900/40 border-2 border-green-400 rounded" />
                  <span className="text-sm"><strong>Green:</strong> High stock (&gt;10 units average)</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-yellow-200 dark:bg-yellow-900/40 border-2 border-yellow-400 rounded" />
                  <span className="text-sm"><strong>Yellow:</strong> Medium stock (5-10 units average)</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-red-200 dark:bg-red-900/40 border-2 border-red-400 rounded" />
                  <span className="text-sm"><strong>Red:</strong> Low stock (&lt;5 units average) - needs restocking</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tips & Tricks */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold text-lg mb-3">💡 Tips & Tricks</h3>
              <ul className="space-y-2 list-disc list-inside text-sm">
                <li>Start with the default layout and modify it gradually</li>
                <li>Leave corridors between aisles for customer flow (at least 1-2 cells wide)</li>
                <li>Group related product categories near each other</li>
                <li>Place high-demand items deeper in the store to increase exposure to other products</li>
                <li>Position checkouts near exits for efficient customer flow</li>
                <li>Keep service desks accessible but not blocking main pathways</li>
                <li>Your layout auto-saves as you make changes</li>
                <li>Use the "Reset" button to restore the default layout if needed</li>
              </ul>
            </CardContent>
          </Card>

          {/* Keyboard Shortcuts */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold text-lg mb-3">⌨️ Pathfinding Modes</h3>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="font-medium mb-1">🎯 Single Path Mode:</p>
                  <ul className="list-disc list-inside ml-2 space-y-1">
                    <li>Click to set start point (green target 🎯)</li>
                    <li>Click to set one destination (red flag 🏁)</li>
                    <li>Path automatically calculates between the two points</li>
                    <li>Best for: Finding the shortest route from A to B</li>
                  </ul>
                </div>
                <div>
                  <p className="font-medium mb-1">🗺️ Multi Path Mode:</p>
                  <ul className="list-disc list-inside ml-2 space-y-1">
                    <li>Click to set start point (green target 🎯)</li>
                    <li>Click multiple cells to add destinations (red flags 🏁)</li>
                    <li>Destinations are numbered (1, 2, 3...)</li>
                    <li>Click a destination again to remove it</li>
                    <li>Route optimizes using nearest neighbor algorithm</li>
                    <li>Best for: Planning multi-stop routes through the store</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Navigation */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold text-lg mb-3">🧭 Navigation</h3>
              <div className="space-y-2 text-sm">
                <p><strong>View Mode:</strong> Click on aisles to view filtered inventory</p>
                <p><strong>Edit Mode:</strong> Click cells to select/deselect them</p>
                <p><strong>Pathfinding Modes:</strong> Click cells to set start/destinations</p>
                <p><strong>Coordinates:</strong> Each cell shows its grid position (row, col) in edit mode</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}
