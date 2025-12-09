import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Pencil, Save, Plus, Trash2, Grid3x3, Settings, Navigation, X, Search } from 'lucide-react';
import { toast } from 'sonner';
import { useProducts } from '@/hooks/useDatabase';
import { useNavigate } from 'react-router-dom';
import LayoutConfigDialog from './LayoutConfigDialog';
import StoreLayoutHelp from './StoreLayoutHelp';

interface GridCell {
  id: string;
  row: number;
  col: number;
  type: 'aisle' | 'corridor' | 'entrance' | 'exit' | 'checkout' | 'service' | 'storage' | 'empty';
  label?: string;
  category?: string;
  color?: string;
}

interface StoreGridConfig {
  rows: number;
  cols: number;
  cellSize: number;
  cells: GridCell[];
}

// Interface pour la sauvegarde complète des paramètres
interface LayoutBackup {
  config: StoreGridConfig;
  isEditMode: boolean;
  selectedCells: string[];
  selectedType: GridCell['type'];
  showConfigDialog: boolean;
  pathfindingMode: 'none' | 'single' | 'multi';
  pathStart: { row: number; col: number } | null;
  pathDestinations: Array<{ row: number; col: number }>;
  calculatedPaths: Array<Array<{ row: number; col: number }>>;
  searchInput: string;
  searchResults: any[];
  showSearchResults: boolean;
  foundProduct: any;
  highlightedAisle: string | null;
  highlightedCells: string[];
  currentLocation: { row: number; col: number } | null;
  showLocationPicker: boolean;
  productRoute: Array<{product: any, location: {row: number, col: number}}>;
}

const defaultConfig: StoreGridConfig = {
  rows: 8,
  cols: 12,
  cellSize: 30,
  cells: []
};

// Interface pour la sauvegarde complète des paramètres
interface LayoutBackup {
  config: StoreGridConfig;
  isEditMode: boolean;
  selectedCells: string[];
  selectedType: GridCell['type'];
  showConfigDialog: boolean;
  pathfindingMode: 'none' | 'single' | 'multi';
  pathStart: { row: number; col: number } | null;
  pathDestinations: Array<{ row: number; col: number }>;
  calculatedPaths: Array<Array<{ row: number; col: number }>>;
  searchInput: string;
  searchResults: any[];
  showSearchResults: boolean;
  foundProduct: any;
  highlightedAisle: string | null;
  highlightedCells: string[];
  currentLocation: { row: number; col: number } | null;
  showLocationPicker: boolean;
  productRoute: Array<{product: any, location: {row: number, col: number}}>;
}

// Interface pour la sauvegarde complète des paramètres
interface LayoutBackup {
  config: StoreGridConfig;
  isEditMode: boolean;
  selectedCells: string[];
  selectedType: GridCell['type'];
  showConfigDialog: boolean;
  pathfindingMode: 'none' | 'single' | 'multi';
  pathStart: { row: number; col: number } | null;
  pathDestinations: Array<{ row: number; col: number }>;
  calculatedPaths: Array<Array<{ row: number; col: number }>>;
  searchInput: string;
  searchResults: any[];
  showSearchResults: boolean;
  foundProduct: any;
  highlightedAisle: string | null;
  highlightedCells: string[];
  currentLocation: { row: number; col: number } | null;
  showLocationPicker: boolean;
  productRoute: Array<{product: any, location: {row: number, col: number}}>;
}

// Initialize default layout
const initializeDefaultLayout = (): GridCell[] => {
  const cells: GridCell[] = [];
  
  // Entrance (top row)
  for (let col = 4; col < 8; col++) {
    cells.push({ id: `0-${col}`, row: 0, col, type: 'entrance', label: 'Entrance' });
  }
  
  // Aisles
  const aisles = [
    { row: 2, col: 1, label: 'A - Smartphones', category: 'Smartphones' },
    { row: 2, col: 4, label: 'B - TV & Projectors', category: 'TV' },
    { row: 2, col: 7, label: 'C - Audio & Video', category: 'Audio' },
    { row: 5, col: 1, label: 'D - Computers', category: 'Computers' },
    { row: 5, col: 4, label: 'E - Home Appliances', category: 'Appliances' },
    { row: 5, col: 7, label: 'F - Accessories', category: 'Accessories' },
  ];
  
  aisles.forEach((aisle, idx) => {
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        cells.push({
          id: `${aisle.row + r}-${aisle.col + c}`,
          row: aisle.row + r,
          col: aisle.col + c,
          type: 'aisle',
          label: aisle.label,
          category: aisle.category,
          color: `hsl(${idx * 60}, 70%, 60%)`
        });
      }
    }
  });
  
  // Storage area
  for (let col = 10; col < 12; col++) {
    for (let row = 2; row < 5; row++) {
      cells.push({ id: `${row}-${col}`, row, col, type: 'storage', label: 'Storage' });
    }
  }
  
  // Checkout area
  for (let col = 1; col < 5; col++) {
    cells.push({ id: `7-${col}`, row: 7, col, type: 'checkout', label: 'Checkout' });
  }
  
  // Service desk
  for (let col = 9; col < 11; col++) {
    cells.push({ id: `7-${col}`, row: 7, col, type: 'service', label: 'Service' });
  }
  
  // Exit
  for (let col = 5; col < 8; col++) {
    cells.push({ id: `7-${col}`, row: 7, col, type: 'exit', label: 'Exit' });
  }
  
  return cells;
};

export default function GridStoreLayout() {
  const [config, setConfig] = useState<StoreGridConfig>(() => {
    const saved = localStorage.getItem('storeLayoutConfig');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return { ...defaultConfig, cells: initializeDefaultLayout() };
      }
    }
    return { ...defaultConfig, cells: initializeDefaultLayout() };
  });
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedCells, setSelectedCells] = useState<Set<string>>(new Set());
  const [selectedType, setSelectedType] = useState<GridCell['type']>('aisle');
  const [showConfigDialog, setShowConfigDialog] = useState(false);
  
  // Pathfinding state
  const [pathfindingMode, setPathfindingMode] = useState<'none' | 'single' | 'multi'>('none');
  const [pathStart, setPathStart] = useState<{ row: number; col: number } | null>(null);
  const [pathDestinations, setPathDestinations] = useState<Array<{ row: number; col: number }>>([]);
  const [calculatedPaths, setCalculatedPaths] = useState<Array<Array<{ row: number; col: number }>>>([]);
  
  // Product search state
  const [searchInput, setSearchInput] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [foundProduct, setFoundProduct] = useState<any>(null);
  const [highlightedAisle, setHighlightedAisle] = useState<string | null>(null);
  const [highlightedCells, setHighlightedCells] = useState<Set<string>>(new Set());
  const [currentLocation, setCurrentLocation] = useState<{ row: number; col: number } | null>(null);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [productRoute, setProductRoute] = useState<Array<{product: any, location: {row: number, col: number}}>>([]);
  
  // Backup state for preserving all settings
  const [layoutBackup, setLayoutBackup] = useState<LayoutBackup | null>(null);
  
  const products = useProducts();
  const navigate = useNavigate();

  // Function to create a complete backup of all layout parameters
  const createLayoutBackup = (): LayoutBackup => {
    return {
      config: JSON.parse(JSON.stringify(config)), // Deep clone
      isEditMode,
      selectedCells: Array.from(selectedCells),
      selectedType,
      showConfigDialog,
      pathfindingMode,
      pathStart,
      pathDestinations: [...pathDestinations],
      calculatedPaths: calculatedPaths.map(path => [...path]),
      searchInput,
      searchResults: [...searchResults],
      showSearchResults,
      foundProduct: foundProduct ? {...foundProduct} : null,
      highlightedAisle,
      highlightedCells: Array.from(highlightedCells),
      currentLocation,
      showLocationPicker,
      productRoute: productRoute.map(item => ({
        product: {...item.product},
        location: {...item.location}
      }))
    };
  };

  // Function to restore all layout parameters from backup
  const restoreLayoutFromBackup = (backup: LayoutBackup) => {
    setConfig(backup.config);
    setIsEditMode(backup.isEditMode);
    setSelectedCells(new Set(backup.selectedCells));
    setSelectedType(backup.selectedType);
    setShowConfigDialog(backup.showConfigDialog);
    setPathfindingMode(backup.pathfindingMode);
    setPathStart(backup.pathStart);
    setPathDestinations([...backup.pathDestinations]);
    setCalculatedPaths(backup.calculatedPaths.map(path => [...path]));
    setSearchInput(backup.searchInput);
    setSearchResults([...backup.searchResults]);
    setShowSearchResults(backup.showSearchResults);
    setFoundProduct(backup.foundProduct ? {...backup.foundProduct} : null);
    setHighlightedAisle(backup.highlightedAisle);
    setHighlightedCells(new Set(backup.highlightedCells));
    setCurrentLocation(backup.currentLocation);
    setShowLocationPicker(backup.showLocationPicker);
    setProductRoute(backup.productRoute.map(item => ({
      product: {...item.product},
      location: {...item.location}
    })));
  };

  // Search and filter products
  const handleProductSearch = (query: string) => {
    setSearchInput(query);
    if (!products || query.trim().length === 0) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    const filtered = products.filter(p =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.sku.toLowerCase().includes(query.toLowerCase()) ||
      p.barcode.toLowerCase().includes(query.toLowerCase())
    );

    setSearchResults(filtered);
    setShowSearchResults(true);
  };

  const handleProductSelect = (product: any) => {
    setFoundProduct(product);
    setSearchInput(product.name);
    setShowSearchResults(false);
    
    // Extract category from product position
    // Position format examples: "Aisle A, Row 1, Shelf 2, Center" or similar
    const position = product.position || '';
    const productName = product.name.toLowerCase();
    
    // Try to find matching aisle by category in the product data
    let matchedAisle = null;
    
    // Strategy 1: Match by product name keywords to category
    const categoryKeywords: { [key: string]: string[] } = {
      'Smartphones': ['phone', 'smartphone'],
      'TV': ['tv', 'television', 'projector'],
      'Audio': ['audio', 'speaker', 'headphone'],
      'Computers': ['laptop', 'computer', 'pc', 'netbook', 'ultrabook', 'workstation'],
      'Appliances': ['appliance', 'refrigerator', 'washer', 'dryer'],
      'Accessories': ['accessory', 'cable', 'case', 'charger'],
    };
    
    for (const [category, keywords] of Object.entries(categoryKeywords)) {
      if (keywords.some(keyword => productName.includes(keyword))) {
        matchedAisle = config.cells.find(cell => 
          cell.type === 'aisle' && 
          cell.category === category
        );
        if (matchedAisle) break;
      }
    }
    
    // Strategy 2: Match by the category field in grid cells
    if (!matchedAisle) {
      matchedAisle = config.cells.find(cell => 
        cell.type === 'aisle' && 
        cell.category && 
        position.toLowerCase().includes(cell.category.toLowerCase())
      );
    }
    
    // Strategy 3: Match by aisle letter (e.g., "Aisle A")
    if (!matchedAisle) {
      const aisleMatch = position.match(/Aisle\s+([A-Z])/i);
      if (aisleMatch) {
        const aisleLetter = aisleMatch[1].toUpperCase();
        matchedAisle = config.cells.find(cell => 
          cell.type === 'aisle' && 
          cell.label?.includes(aisleLetter)
        );
      }
    }

    if (matchedAisle) {
      // Highlight the aisle by setting its category
      const aisleIdentifier = matchedAisle.category || matchedAisle.label || '';
      setHighlightedAisle(aisleIdentifier);
      
      // Find all cells that belong to this aisle and highlight them
      const aisleCells = config.cells.filter(cell => 
        cell.type === 'aisle' && 
        (cell.category === aisleIdentifier || 
         cell.label === aisleIdentifier ||
         cell.category === matchedAisle.category ||
         cell.label === matchedAisle.label)
      );
      
      const cellIds = new Set(aisleCells.map(cell => cell.id));
      setHighlightedCells(cellIds);
      
      toast.success(`📍 ${product.name} is located in ${matchedAisle.label}`, {
        duration: 5000,
      });
    } else {
      setHighlightedAisle(null);
      setHighlightedCells(new Set());
      toast.info(`Product location: ${position}`, {
        description: 'This location might not be mapped in the current layout',
        duration: 4000,
      });
    }
  };

  const clearSearch = () => {
    setSearchInput('');
    setFoundProduct(null);
    setSearchResults([]);
    setShowSearchResults(false);
    setHighlightedAisle(null);
    setHighlightedCells(new Set());
  };
  
  const addProductToRoute = () => {
    if (!foundProduct || highlightedCells.size === 0) {
      toast.error('Please search for a product first');
      return;
    }
    
    if (!currentLocation) {
      toast.error('Please set your current location first');
      return;
    }
    
    // Get the first cell of the highlighted aisle
    const firstCellId = Array.from(highlightedCells)[0];
    const [row, col] = firstCellId.split('-').map(Number);
    
    // Check if product already in route
    const exists = productRoute.some(item => item.product.id === foundProduct.id);
    if (exists) {
      toast.warning('Product already in your route');
      return;
    }
    
    // Add to route
    const newRoute = [...productRoute, { product: foundProduct, location: { row, col } }];
    setProductRoute(newRoute);
    
    // Calculate paths
    if (newRoute.length === 1) {
      // Single destination
      setPathfindingMode('single');
      setPathStart(currentLocation);
      setPathDestinations([{ row, col }]);
      toast.success(`📍 Added ${foundProduct.name} to route`);
    } else {
      // Multiple destinations
      setPathfindingMode('multi');
      setPathStart(currentLocation);
      setPathDestinations(newRoute.map(item => item.location));
      toast.success(`📍 Added ${foundProduct.name} (Stop #${newRoute.length})`);
    }
    
    // Clear search for next product
    setSearchInput('');
    setFoundProduct(null);
    setShowSearchResults(false);
    setHighlightedAisle(null);
    setHighlightedCells(new Set());
  };
  
  const removeProductFromRoute = (productId: number) => {
    const newRoute = productRoute.filter(item => item.product.id !== productId);
    setProductRoute(newRoute);
    
    if (newRoute.length === 0) {
      // No more products, clear pathfinding
      setPathfindingMode('none');
      setPathStart(null);
      setPathDestinations([]);
      setCalculatedPaths([]);
      toast.info('Route cleared');
    } else if (newRoute.length === 1) {
      // Back to single destination
      setPathfindingMode('single');
      setPathStart(currentLocation);
      setPathDestinations([newRoute[0].location]);
      toast.success('Product removed from route');
    } else {
      // Still multiple destinations
      setPathStart(currentLocation);
      setPathDestinations(newRoute.map(item => item.location));
      toast.success('Product removed from route');
    }
  };
  
  const clearRoute = () => {
    setProductRoute([]);
    setPathfindingMode('none');
    setPathStart(null);
    setPathDestinations([]);
    setCalculatedPaths([]);
    toast.success('Route cleared');
  };
  
  const setProductAsDestination = () => {
    // This is now just an alias for addProductToRoute
    addProductToRoute();
  };
  
  const toggleLocationPicker = () => {
    if (!showLocationPicker) {
      // Create a complete backup of all settings before enabling location picker
      const backup = createLayoutBackup();
      setLayoutBackup(backup);
      toast.info('Click on the map to set your current location 📍 - All settings will be preserved');
    }
    setShowLocationPicker(!showLocationPicker);
  };

  // Auto-save layout
  useEffect(() => {
    if (config.cells.length > 0) {
      localStorage.setItem('storeLayoutConfig', JSON.stringify(config));
    }
  }, [config]);

  const getCellData = (row: number, col: number): GridCell | undefined => {
    return config.cells.find(cell => cell.row === row && cell.col === col);
  };

  const calculateAisleStock = (category?: string) => {
    if (!products || !category) return 'high';
    const aisleProducts = products.filter(p => 
      p.category && category && p.category.toLowerCase().includes(category.toLowerCase())
    );
    if (aisleProducts.length === 0) return 'high';
    
    const avgStock = aisleProducts.reduce((sum, p) => sum + (p.stock?.shelf || 0), 0) / aisleProducts.length;
    if (avgStock < 5) return 'low';
    if (avgStock < 10) return 'medium';
    return 'high';
  };

  const getCellColor = (cell: GridCell | undefined) => {
    if (!cell) return 'bg-white dark:bg-gray-900';
    
    if (cell.type === 'aisle') {
      // Check if this aisle should be highlighted
      const isHighlighted = highlightedAisle && (
        cell.category === highlightedAisle || 
        cell.label === highlightedAisle ||
        cell.label?.includes(highlightedAisle) ||
        highlightedAisle.includes(cell.label || '')
      );
      
      if (isHighlighted) {
        return 'bg-blue-400 dark:bg-blue-600 border-blue-600 ring-4 ring-blue-300 animate-pulse';
      }
      
      const stockLevel = calculateAisleStock(cell.category);
      if (stockLevel === 'low') return 'bg-red-200 dark:bg-red-900/40 border-red-400';
      if (stockLevel === 'medium') return 'bg-yellow-200 dark:bg-yellow-900/40 border-yellow-400';
      return 'bg-emerald-200 dark:bg-emerald-900/40 border-emerald-400';
    }
    
    const colors = {
      corridor: 'bg-gray-100 dark:bg-gray-800',
      entrance: 'bg-indigo-200 dark:bg-indigo-900/40 border-indigo-400',
      exit: 'bg-violet-200 dark:bg-violet-900/40 border-violet-400',
      checkout: 'bg-orange-200 dark:bg-orange-900/40 border-orange-400',
      service: 'bg-teal-200 dark:bg-teal-900/40 border-teal-400',
      storage: 'bg-amber-200 dark:bg-amber-900/40 border-amber-400',
      empty: 'bg-white dark:bg-gray-900'
    };
    
    return colors[cell.type] || colors.empty;
  };

  const handleCellClick = (row: number, col: number) => {
    const cellId = `${row}-${col}`;
    const cell = getCellData(row, col);
    
    // Location picker mode
    if (showLocationPicker) {
      // Restore all settings from backup before setting the new location
      if (layoutBackup) {
        restoreLayoutFromBackup(layoutBackup);
        setLayoutBackup(null); // Clear the backup after restoration
      }
      
      // Set the new current location while preserving all other settings
      setCurrentLocation({ row, col });
      setShowLocationPicker(false);
      toast.success('Current location set! 📍 - All settings preserved');
      return;
    }
    
    if (isEditMode) {
      // Edit mode: toggle cell selection
      setSelectedCells(prev => {
        const newSet = new Set(prev);
        if (newSet.has(cellId)) {
          newSet.delete(cellId);
        } else {
          newSet.add(cellId);
        }
        return newSet;
      });
    } else if (pathfindingMode === 'single') {
      // Single pathfinding mode: current location is always the start point
      if (!currentLocation) {
        toast.error('Please set your current location first');
        return;
      }
      
      // Set destination and calculate path
      setPathStart(currentLocation);
      setPathDestinations([{ row, col }]);
      toast.success('Calculating path from your location...');
    } else if (pathfindingMode === 'multi') {
      // Multi pathfinding mode: current location is always the start point
      if (!currentLocation) {
        toast.error('Please set your current location first');
        return;
      }
      
      // Set start point to current location if not already set
      if (!pathStart) {
        setPathStart(currentLocation);
      }
      
      // Check if clicking same point to remove it
      const existingIndex = pathDestinations.findIndex(d => d.row === row && d.col === col);
      if (existingIndex >= 0) {
        setPathDestinations(prev => prev.filter((_, i) => i !== existingIndex));
        toast.info('Destination removed');
      } else {
        setPathDestinations(prev => [...prev, { row, col }]);
        toast.success(`Destination ${pathDestinations.length + 1} added`);
      }
    } else {
      // View mode: navigate to inventory filtered by aisle
      if (cell?.type === 'aisle' && cell.category) {
        toast.success(`Viewing ${cell.label}`);
        navigate(`/inventory?category=${cell.category}`);
      }
    }
  };

  // A* Pathfinding Algorithm
  const findPath = (start: { row: number; col: number }, end: { row: number; col: number }): Array<{ row: number; col: number }> => {
    // Helper function to check if a cell is walkable
    const isWalkable = (row: number, col: number): boolean => {
      if (row < 0 || row >= config.rows || col < 0 || col >= config.cols) return false;
      
      // Start and end points are always walkable
      if (row === start.row && col === start.col) return true;
      if (row === end.row && col === end.col) return true;
      
      const cell = getCellData(row, col);
      // Corridors, entrances, exits, and empty cells are walkable
      // Aisles (shelves), checkouts, service, and storage are NOT walkable (obstacles)
      if (!cell) return true; // Empty cells are walkable
      return cell.type === 'corridor' || 
             cell.type === 'entrance' || 
             cell.type === 'exit' || 
             cell.type === 'empty';
    };

    // Manhattan distance heuristic
    const heuristic = (a: { row: number; col: number }, b: { row: number; col: number }): number => {
      return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
    };

    interface Node {
      row: number;
      col: number;
      g: number; // Cost from start
      h: number; // Heuristic to end
      f: number; // Total cost
      parent: Node | null;
    }

    const openSet: Node[] = [];
    const closedSet = new Set<string>();

    const startNode: Node = {
      row: start.row,
      col: start.col,
      g: 0,
      h: heuristic(start, end),
      f: heuristic(start, end),
      parent: null
    };

    openSet.push(startNode);

    while (openSet.length > 0) {
      // Find node with lowest f score
      openSet.sort((a, b) => a.f - b.f);
      const current = openSet.shift()!;

      // Check if we reached the end
      if (current.row === end.row && current.col === end.col) {
        // Reconstruct path
        const path: Array<{ row: number; col: number }> = [];
        let node: Node | null = current;
        while (node) {
          path.unshift({ row: node.row, col: node.col });
          node = node.parent;
        }
        return path;
      }

      closedSet.add(`${current.row}-${current.col}`);

      // Check neighbors (up, down, left, right)
      const neighbors = [
        { row: current.row - 1, col: current.col }, // Up
        { row: current.row + 1, col: current.col }, // Down
        { row: current.row, col: current.col - 1 }, // Left
        { row: current.row, col: current.col + 1 }, // Right
      ];

      for (const neighbor of neighbors) {
        if (!isWalkable(neighbor.row, neighbor.col)) continue;
        
        const neighborId = `${neighbor.row}-${neighbor.col}`;
        if (closedSet.has(neighborId)) continue;

        const g = current.g + 1;
        const h = heuristic(neighbor, end);
        const f = g + h;

        const existingNode = openSet.find(n => n.row === neighbor.row && n.col === neighbor.col);
        
        if (existingNode) {
          if (g < existingNode.g) {
            existingNode.g = g;
            existingNode.f = f;
            existingNode.parent = current;
          }
        } else {
          openSet.push({
            row: neighbor.row,
            col: neighbor.col,
            g,
            h,
            f,
            parent: current
          });
        }
      }
    }

    return []; // No path found
  };

  // Effect to calculate paths when destinations are set
  useEffect(() => {
    if (!pathStart || pathDestinations.length === 0) {
      setCalculatedPaths([]);
      return;
    }

    if (pathfindingMode === 'single') {
      // Single path from start to first destination
      const path = findPath(pathStart, pathDestinations[0]);
      if (path.length > 0) {
        setCalculatedPaths([path]);
        toast.success(`Path found! ${path.length} steps.`);
      } else {
        toast.error('No path found to destination.');
        setCalculatedPaths([]);
      }
    } else if (pathfindingMode === 'multi') {
      // Multiple paths: optimize route through all destinations
      const paths = calculateOptimalMultiPath(pathStart, pathDestinations);
      if (paths.length > 0) {
        const totalSteps = paths.reduce((sum, path) => sum + path.length, 0);
        setCalculatedPaths(paths);
        toast.success(`Route found! ${pathDestinations.length} stops, ${totalSteps} total steps.`);
      } else {
        toast.error('Could not find path to all destinations.');
        setCalculatedPaths([]);
      }
    }
  }, [pathStart, pathDestinations, config, pathfindingMode]);

  // Calculate optimal route through multiple destinations (greedy nearest neighbor)
  const calculateOptimalMultiPath = (start: { row: number; col: number }, destinations: Array<{ row: number; col: number }>): Array<Array<{ row: number; col: number }>> => {
    if (destinations.length === 0) return [];
    
    const paths: Array<Array<{ row: number; col: number }>> = [];
    let currentPos = start;
    const remainingDests = [...destinations];

    while (remainingDests.length > 0) {
      // Find nearest unvisited destination
      let nearestIndex = 0;
      let shortestPath: Array<{ row: number; col: number }> = [];
      let shortestDistance = Infinity;

      for (let i = 0; i < remainingDests.length; i++) {
        const path = findPath(currentPos, remainingDests[i]);
        if (path.length > 0 && path.length < shortestDistance) {
          shortestDistance = path.length;
          shortestPath = path;
          nearestIndex = i;
        }
      }

      if (shortestPath.length === 0) {
        // No path found to any remaining destination
        return paths; // Return partial paths
      }

      paths.push(shortestPath);
      currentPos = remainingDests[nearestIndex];
      remainingDests.splice(nearestIndex, 1);
    }

    return paths;
  };

  const togglePathfindingMode = (mode: 'single' | 'multi') => {
    if (pathfindingMode === mode) {
      // Turn off pathfinding
      setPathfindingMode('none');
      setPathStart(null);
      setPathDestinations([]);
      setCalculatedPaths([]);
    } else {
      // Switch to new mode
      setPathfindingMode(mode);
      
      // If current location is set, use it as the start point
      if (currentLocation) {
        setPathStart(currentLocation);
        toast.success(`Using your current location as start point 📍`);
      } else {
        setPathStart(null);
      }
      
      setPathDestinations([]);
      setCalculatedPaths([]);
      
      if (mode === 'single') {
        if (!currentLocation) {
          toast.info('Single pathfinding: Click start, then destination.');
        } else {
          toast.info('Click destination on the map.');
        }
      } else {
        if (!currentLocation) {
          toast.info('Multi pathfinding: Click start, then multiple destinations.');
        } else {
          toast.info('Click multiple destinations on the map.');
        }
      }
    }
  };

  const clearPath = () => {
    // Reset path start to current location if available, otherwise null
    if (currentLocation && pathfindingMode !== 'none') {
      setPathStart(currentLocation);
      toast.success('Path cleared. Your location is still set as start point.');
    } else {
      setPathStart(null);
      toast.success('Paths cleared');
    }
    setPathDestinations([]);
    setCalculatedPaths([]);
  };

  const applyCellType = () => {
    if (selectedCells.size === 0) {
      toast.error('Please select cells first');
      return;
    }

    if (selectedType === 'aisle') {
      // Open configuration dialog for aisles
      setShowConfigDialog(true);
      return;
    }

    // If type is 'empty', remove cells instead of adding them
    if (selectedType === 'empty') {
      const newCells = config.cells.filter(cell => !selectedCells.has(cell.id));
      setConfig({ ...config, cells: newCells });
      setSelectedCells(new Set());
      toast.success(`Cleared ${selectedCells.size} cells`);
      return;
    }

    const newCells = [...config.cells];
    
    selectedCells.forEach(cellId => {
      const [row, col] = cellId.split('-').map(Number);
      const existingIndex = newCells.findIndex(c => c.id === cellId);
      
      const label = selectedType.charAt(0).toUpperCase() + selectedType.slice(1);
      
      if (existingIndex >= 0) {
        newCells[existingIndex] = { id: cellId, row, col, type: selectedType, label };
      } else {
        newCells.push({ id: cellId, row, col, type: selectedType, label });
      }
    });
    
    setConfig({ ...config, cells: newCells });
    setSelectedCells(new Set());
    toast.success(`Applied ${selectedType} to ${selectedCells.size} cells`);
  };

  const handleConfigApply = (cells: GridCell[]) => {
    // Check if any of the cells are 'empty' type
    const hasEmptyType = cells.some(c => c.type === 'empty');
    
    if (hasEmptyType) {
      // Remove cells if type is empty
      const newCells = config.cells.filter(c => !selectedCells.has(c.id));
      setConfig({ ...config, cells: newCells });
      setSelectedCells(new Set());
      toast.success(`Cleared ${selectedCells.size} cells`);
    } else {
      // Normal apply logic
      const newCells = [...config.cells].filter(c => !selectedCells.has(c.id));
      newCells.push(...cells);
      setConfig({ ...config, cells: newCells });
      setSelectedCells(new Set());
    }
  };

  const clearSelectedCells = () => {
    if (selectedCells.size === 0) return;
    
    const newCells = config.cells.filter(cell => !selectedCells.has(cell.id));
    setConfig({ ...config, cells: newCells });
    setSelectedCells(new Set());
    toast.success(`Cleared ${selectedCells.size} cells - now empty`);
  };

  const saveLayout = () => {
    localStorage.setItem('storeLayoutConfig', JSON.stringify(config));
    toast.success('Layout saved successfully!');
    setIsEditMode(false);
  };

  const resetLayout = () => {
    if (confirm('Are you sure you want to reset to default layout?')) {
      setConfig({ ...defaultConfig, cells: initializeDefaultLayout() });
      setSelectedCells(new Set());
      toast.success('Layout reset to default');
    }
  };

  const updateGridSize = (rows: number, cols: number) => {
    setConfig({ ...config, rows, cols });
  };

  const cellTypes: Array<{ type: GridCell['type']; label: string; icon: string }> = [
    { type: 'aisle', label: 'Aisle', icon: '🏪' },
    { type: 'corridor', label: 'Corridor', icon: '🚶' },
    { type: 'entrance', label: 'Entrance', icon: '🚪' },
    { type: 'exit', label: 'Exit', icon: '🔚' },
    { type: 'checkout', label: 'Checkout', icon: '💳' },
    { type: 'service', label: 'Service', icon: '🛎️' },
    { type: 'storage', label: 'Storage', icon: '📦' },
    { type: 'empty', label: 'Empty', icon: '⬜' },
  ];

  return (
    <div className="space-y-4">
      <LayoutConfigDialog
        open={showConfigDialog}
        onOpenChange={setShowConfigDialog}
        selectedCells={selectedCells}
        onApply={handleConfigApply}
      />
      
      {/* Controls */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="flex gap-2">
            <Button
              variant={isEditMode ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                setIsEditMode(!isEditMode);
                if (pathfindingMode !== 'none') setPathfindingMode('none');
              }}
              disabled={pathfindingMode !== 'none'}
            >
              <Pencil className="w-4 h-4 mr-2" />
              {isEditMode ? 'Exit Edit Mode' : 'Edit Layout'}
            </Button>
            
            {isEditMode && (
              <>
                <Button variant="outline" size="sm" onClick={saveLayout}>
                  <Save className="w-4 h-4 mr-2" />
                  Save
                </Button>
                <Button variant="outline" size="sm" onClick={resetLayout}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Reset
                </Button>
              </>
            )}

          {!isEditMode && (
            <>
              <Button
                variant={showLocationPicker ? 'default' : 'outline'}
                size="sm"
                onClick={toggleLocationPicker}
              >
                <Navigation className="w-4 h-4 mr-2" />
                {showLocationPicker ? 'Click on Map...' : 'Set Current Location'}
              </Button>
              
              <Button
                variant={pathfindingMode === 'single' ? 'default' : 'outline'}
                size="sm"
                onClick={() => togglePathfindingMode('single')}
              >
                <Navigation className="w-4 h-4 mr-2" />
                Single Path
              </Button>
              
              <Button
                variant={pathfindingMode === 'multi' ? 'default' : 'outline'}
                size="sm"
                onClick={() => togglePathfindingMode('multi')}
              >
                <Navigation className="w-4 h-4 mr-2" />
                Multi Path
              </Button>
            </>
          )}

            {productRoute.length > 0 && (
              <Button variant="outline" size="sm" onClick={clearRoute}>
                <X className="w-4 h-4 mr-2" />
                Clear Route
              </Button>
            )}
            
            <StoreLayoutHelp />
          </div>

          {/* Current Location Status */}
          {currentLocation && !isEditMode && (
            <div className="flex items-center gap-2 px-3 py-2 bg-purple-50 dark:bg-purple-950/30 border-2 border-purple-300 dark:border-purple-700 rounded-lg text-sm shadow-sm">
              <div className="w-4 h-4 rounded-full bg-purple-500 animate-pulse" />
              <span className="font-semibold text-purple-900 dark:text-purple-100">
                📍 You are at: Row {currentLocation.row}, Col {currentLocation.col}
              </span>
              <Button 
                size="sm" 
                variant="ghost" 
                onClick={() => {
                  setCurrentLocation(null);
                  clearRoute();
                  toast.info('Location cleared. Set a new location to create routes.');
                }}
                className="h-6 px-2 ml-auto hover:bg-purple-200 dark:hover:bg-purple-800"
                title="Clear location and route"
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
          )}
          
          {/* Onboarding Message */}
          {!currentLocation && !isEditMode && productRoute.length === 0 && (
            <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/30 dark:to-purple-950/30 border-2 border-dashed border-blue-300 dark:border-blue-700 rounded-lg">
              <div className="flex items-start gap-3">
                <div className="text-3xl">🗺️</div>
                <div className="flex-1">
                  <h3 className="font-bold text-blue-900 dark:text-blue-100 mb-2">
                    Welcome to Smart Navigation!
                  </h3>
                  <div className="space-y-2 text-sm text-blue-800 dark:text-blue-200">
                    <p className="flex items-start gap-2">
                      <span className="font-bold text-lg">1️⃣</span>
                      <span>Click <strong>"Set Current Location"</strong> button above, then click where you are on the map</span>
                    </p>
                    <p className="flex items-start gap-2">
                      <span className="font-bold text-lg">2️⃣</span>
                      <span>Search for products you want to find in the store</span>
                    </p>
                    <p className="flex items-start gap-2">
                      <span className="font-bold text-lg">3️⃣</span>
                      <span>Add them to your route - we'll create the optimal path!</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {isEditMode && (
            <div className="flex gap-2 items-center">
              <span className="text-sm font-medium">Grid Size:</span>
              <input
                type="number"
                value={config.rows}
                onChange={(e) => updateGridSize(Number(e.target.value), config.cols)}
                className="w-16 px-2 py-1 border rounded text-sm"
                min="5"
                max="100"
              />
              <span className="text-sm">×</span>
              <input
                type="number"
                value={config.cols}
                onChange={(e) => updateGridSize(config.rows, Number(e.target.value))}
                className="w-16 px-2 py-1 border rounded text-sm"
                min="5"
                max="100"
              />
            </div>
          )}
        </div>

        {/* Product Search */}
        {!isEditMode && pathfindingMode === 'none' && (
          <div className="mt-4 space-y-3">
            <div className="relative">
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <Input
                    placeholder="Search product by name, SKU, or barcode..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && searchInput.trim()) {
                        handleProductSearch(searchInput);
                      }
                    }}
                    className="pl-10"
                  />
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                  {showSearchResults && searchResults.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
                      {searchResults.map((product) => (
                        <button
                          key={product.id}
                          onClick={() => handleProductSelect(product)}
                          className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 border-b border-gray-100 dark:border-gray-700 last:border-b-0 transition-colors"
                        >
                          <div className="font-medium text-sm">{product.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {product.position} • Stock: {product.stock?.shelf || 0}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <Button 
                  size="sm" 
                  onClick={() => handleProductSearch(searchInput)}
                  disabled={!searchInput.trim()}
                >
                  <Search className="w-4 h-4 mr-2" />
                  Search
                </Button>
                {foundProduct && (
                  <Button size="sm" variant="outline" onClick={clearSearch}>
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
            {foundProduct && (
              <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg space-y-3">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-blue-500 animate-pulse" />
                    <span className="font-semibold text-blue-900 dark:text-blue-100">Product Found</span>
                  </div>
                  {highlightedAisle && (
                    <span className="text-xs bg-blue-200 dark:bg-blue-800 px-2 py-1 rounded">
                      📍 Highlighted
                    </span>
                  )}
                </div>
                <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border border-blue-200 dark:border-blue-700">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="col-span-2"><span className="font-medium text-blue-700 dark:text-blue-300">Product:</span> <span className="font-semibold">{foundProduct.name}</span></div>
                    <div><span className="font-medium">Location:</span> {foundProduct.position}</div>
                    <div><span className="font-medium">Stock:</span> {foundProduct.stock?.shelf || 0} units</div>
                    <div><span className="font-medium">Price:</span> €{foundProduct.price}</div>
                    <div><span className="font-medium">SKU:</span> {foundProduct.sku}</div>
                  </div>
                </div>
                {highlightedAisle && (
                  <div className="space-y-2">
                    {!currentLocation ? (
                      <div className="p-3 bg-yellow-50 dark:bg-yellow-950/30 border-2 border-yellow-300 dark:border-yellow-700 rounded-lg">
                        <div className="flex items-start gap-2">
                          <span className="text-xl">⚠️</span>
                          <div>
                            <p className="font-semibold text-yellow-900 dark:text-yellow-100 text-sm mb-1">
                              Set Your Location First
                            </p>
                            <p className="text-xs text-yellow-700 dark:text-yellow-300 mb-2">
                              Before adding products to your route, please click "Set Current Location" above and click where you are on the map.
                            </p>
                            <Button 
                              size="sm" 
                              onClick={toggleLocationPicker}
                              variant="default"
                              className="w-full bg-yellow-600 hover:bg-yellow-700"
                            >
                              <Navigation className="w-4 h-4 mr-2" />
                              Set My Location Now
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-950/30 px-2 py-1.5 rounded">
                          ✅ Your location is set at ({currentLocation.row}, {currentLocation.col})
                        </div>
                        <Button 
                          size="default" 
                          onClick={addProductToRoute}
                          className="w-full text-base py-6"
                          variant="default"
                        >
                          <Navigation className="w-5 h-5 mr-2" />
                          {productRoute.length === 0 
                            ? '🗺️ Start Route with This Product' 
                            : `➕ Add as Stop #${productRoute.length + 1}`}
                        </Button>
                        <p className="text-xs text-center text-muted-foreground">
                          {productRoute.length === 0 
                            ? 'This will create a direct path from your location'
                            : 'This will optimize your route with multiple stops'}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Product Route List */}
            {productRoute.length > 0 && (
              <div className="mt-3 p-4 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 border-2 border-green-300 dark:border-green-700 rounded-lg shadow-md">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center">
                      <Navigation className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-green-900 dark:text-green-100 text-lg">
                        Your Shopping Route
                      </h3>
                      <p className="text-xs text-green-700 dark:text-green-300">
                        {productRoute.length} {productRoute.length === 1 ? 'product' : 'products'} • 
                        {pathfindingMode === 'single' ? ' Direct path' : ' Optimized route'}
                      </p>
                    </div>
                  </div>
                  <Button 
                    size="sm" 
                    variant="destructive"
                    onClick={clearRoute}
                    className="text-xs"
                  >
                    <X className="w-3 h-3 mr-1" />
                    Clear All
                  </Button>
                </div>
                
                <div className="space-y-2">
                  {productRoute.map((item, index) => (
                    <div 
                      key={item.product.id}
                      className="flex items-center gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border-2 border-green-200 dark:border-green-700 hover:shadow-md transition-all"
                    >
                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 text-white text-sm flex items-center justify-center font-bold shadow-md">
                          {index + 1}
                        </div>
                        {index < productRoute.length - 1 && (
                          <div className="w-0.5 h-6 bg-green-300 dark:bg-green-700 mt-1"></div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm text-gray-900 dark:text-gray-100 truncate">
                          {item.product.name}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          📍 {item.product.position}
                        </div>
                        <div className="flex gap-3 mt-1 text-xs">
                          <span className="text-green-600 dark:text-green-400">
                            💰 €{item.product.price}
                          </span>
                          <span className="text-blue-600 dark:text-blue-400">
                            📦 {item.product.stock?.shelf || 0} in stock
                          </span>
                        </div>
                      </div>
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        onClick={() => removeProductFromRoute(item.product.id)}
                        className="h-8 w-8 p-0 hover:bg-red-100 dark:hover:bg-red-900/30"
                        title="Remove from route"
                      >
                        <X className="w-4 h-4 text-red-600" />
                      </Button>
                    </div>
                  ))}
                </div>
                
                {calculatedPaths.length > 0 && (
                  <div className="mt-3 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg border border-blue-300 dark:border-blue-700">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-blue-900 dark:text-blue-100">
                        📊 Total Distance:
                      </span>
                      <span className="text-lg font-bold text-blue-600 dark:text-blue-400">
                        {calculatedPaths.reduce((sum, path) => sum + path.length, 0)} steps
                      </span>
                    </div>
                  </div>
                )}
                
                <div className="mt-3 p-2 bg-green-100 dark:bg-green-900/20 rounded text-xs text-center text-green-700 dark:text-green-300">
                  💡 Tip: Follow the blue path on the map from your location (📍) through each numbered stop!
                </div>
              </div>
            )}
          </div>
        )}

        {/* Cell Type Selector */}
        {isEditMode && (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              {cellTypes.map(({ type, label, icon }) => (
                <Button
                  key={type}
                  variant={selectedType === type ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedType(type)}
                >
                  <span className="mr-1">{icon}</span>
                  {label}
                </Button>
              ))}
            </div>
            
            {selectedCells.size > 0 && (
              <div className="flex gap-2">
                <Button size="sm" onClick={applyCellType}>
                  <Plus className="w-4 h-4 mr-2" />
                  Apply to {selectedCells.size} cell(s)
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowConfigDialog(true)}>
                  <Settings className="w-4 h-4 mr-2" />
                  Advanced
                </Button>
                <Button size="sm" variant="destructive" onClick={clearSelectedCells}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Clear
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Grid */}
      <Card className="p-4">
        <div className="overflow-auto">
          <div
            className="inline-grid gap-1 border-2 border-gray-300 dark:border-gray-700 p-2 rounded-lg bg-gray-50 dark:bg-gray-900"
            style={{
              gridTemplateColumns: `repeat(${config.cols}, ${config.cellSize}px)`,
              gridTemplateRows: `repeat(${config.rows}, ${config.cellSize}px)`
            }}
          >
            {Array.from({ length: config.rows }, (_, row) =>
              Array.from({ length: config.cols }, (_, col) => {
                const cell = getCellData(row, col);
                const cellId = `${row}-${col}`;
                const isSelected = selectedCells.has(cellId);
                const isHighlightedFromSearch = highlightedCells.has(cellId);
                const isCurrentLocation = currentLocation?.row === row && currentLocation?.col === col;
                const isPathCell = calculatedPaths.some(path => path.some(p => p.row === row && p.col === col));
                const isStartPoint = pathStart?.row === row && pathStart?.col === col;
                const destIndex = pathDestinations.findIndex(d => d.row === row && d.col === col);
                const isDestination = destIndex >= 0;
                
                return (
                  <div
                    key={cellId}
                    onClick={() => handleCellClick(row, col)}
                    className={`
                      border-2 rounded flex items-center justify-center text-xs font-medium
                      transition-all cursor-pointer relative
                      ${getCellColor(cell)}
                      ${isSelected ? 'ring-4 ring-blue-500 scale-95' : ''}
                      ${isHighlightedFromSearch ? 'ring-4 ring-yellow-400 scale-105 shadow-xl' : ''}
                      ${isCurrentLocation ? 'bg-purple-500 border-purple-600 ring-4 ring-purple-300' : ''}
                      ${showLocationPicker ? 'hover:ring-2 hover:ring-purple-400' : ''}
                      ${!isEditMode && !showLocationPicker && pathfindingMode === 'none' && cell?.type === 'aisle' ? 'hover:scale-105 hover:shadow-lg' : ''}
                      ${isEditMode ? 'hover:ring-2 hover:ring-gray-400' : ''}
                      ${pathfindingMode !== 'none' ? 'hover:ring-2 hover:ring-blue-400' : ''}
                      ${isPathCell && !isStartPoint && !isDestination ? 'bg-blue-400/60 border-blue-500' : ''}
                      ${isStartPoint ? 'bg-green-500 border-green-600 ring-4 ring-green-300' : ''}
                      ${isDestination ? 'bg-red-500 border-red-600 ring-4 ring-red-300' : ''}
                    `}
                    style={{
                      minHeight: config.cellSize,
                      minWidth: config.cellSize
                    }}
                  >
                    {cell && !isStartPoint && !isDestination && !isCurrentLocation && (
                      <div className="text-center p-0.5 overflow-hidden">
                        <div className="font-bold text-[8px] leading-tight truncate">{cell.label}</div>
                        {cell.type === 'aisle' && cell.category && (
                          <div className="text-[6px] text-gray-600 dark:text-gray-300 mt-0.5">
                            {calculateAisleStock(cell.category).toUpperCase()}
                          </div>
                        )}
                      </div>
                    )}
                    {isCurrentLocation && (
                      <div className="flex flex-col items-center justify-center text-white font-bold">
                        <div className="text-sm">📍</div>
                        <div className="text-[6px] bg-black/30 px-1 rounded mt-0.5">YOU</div>
                      </div>
                    )}
                    {isStartPoint && (
                      <div className="text-white font-bold text-sm">🎯</div>
                    )}
                    {isDestination && (
                      <div className="flex flex-col items-center justify-center text-white font-bold">
                        <div className="text-sm">🏁</div>
                        {pathfindingMode === 'multi' && pathDestinations.length > 1 && (
                          <div className="text-[8px] bg-black/30 px-1 rounded">{destIndex + 1}</div>
                        )}
                      </div>
                    )}
                    {isPathCell && !isStartPoint && !isDestination && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-1.5 h-1.5 bg-blue-600 rounded-full" />
                      </div>
                    )}
                    {isEditMode && (
                      <div className="absolute top-0 right-0 text-[6px] bg-black/20 px-0.5 rounded-bl">
                        {row},{col}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Card>

      {/* Legend */}
      <Card className="p-4">
        <h3 className="font-semibold mb-3 flex items-center gap-2">
          <Grid3x3 className="w-4 h-4" />
          Legend
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
          {cellTypes.map(({ type, label, icon }) => (
            <div key={type} className="flex items-center gap-2">
              <div className={`w-6 h-6 rounded border-2 ${getCellColor({ id: '', row: 0, col: 0, type })}`} />
              <span>{icon} {label}</span>
            </div>
          ))}
        </div>
        
        <div className="mt-4 pt-4 border-t">
          <h4 className="font-medium mb-2">Stock Levels (for Aisles):</h4>
          <div className="flex gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-emerald-200 dark:bg-emerald-900/40 border-2 border-emerald-400" />
              <span>High (&gt;10)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-yellow-200 dark:bg-yellow-900/40 border-2 border-yellow-400" />
              <span>Medium (5-10)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-red-200 dark:bg-red-900/40 border-2 border-red-400" />
              <span>Low (&lt;5)</span>
            </div>
          </div>
        </div>

        {/* Pathfinding Legend */}
        <div className="mt-4 pt-4 border-t">
          <h4 className="font-medium mb-2 flex items-center gap-2">
            <Navigation className="w-4 h-4" />
            Pathfinding:
          </h4>
          <div className="flex gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center text-white text-xs">🎯</div>
              <span>Start Point</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-red-500 flex items-center justify-center text-white text-xs">🏁</div>
              <span>End Point</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-blue-400 border-2 border-blue-500 flex items-center justify-center">
                <div className="w-2 h-2 bg-blue-600 rounded-full" />
              </div>
              <span>Path</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}