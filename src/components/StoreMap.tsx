import { useProducts } from '@/hooks/useDatabase';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

export default function StoreMap() {
  const products = useProducts();
  const navigate = useNavigate();

  const calculateAisleStock = (aisle: string) => {
    if (!products) return 'high';
    const aisleProducts = products.filter(p => p.position.includes(`Aisle ${aisle}`));
    if (aisleProducts.length === 0) return 'high';
    
    const avgStock = aisleProducts.reduce((sum, p) => sum + p.stock.shelf, 0) / aisleProducts.length;
    if (avgStock < 5) return 'low';
    if (avgStock < 10) return 'medium';
    return 'high';
  };

  const getAisleColor = (level: string) => {
    if (level === 'low') return '#ef4444';
    if (level === 'medium') return '#f59e0b';
    return '#22c55e';
  };

  const handleAisleClick = (aisle: string) => {
    toast.success(`Filtering by Aisle ${aisle}`);
    navigate(`/inventory?aisle=${aisle}`);
  };

  const aisles = [
    { id: 'A', name: 'Smartphones', x: 60, y: 200, width: 180, height: 150 },
    { id: 'B', name: 'Tablets', x: 280, y: 200, width: 180, height: 150 },
    { id: 'C', name: 'Computers', x: 500, y: 200, width: 180, height: 150 },
    { id: 'D', name: 'Home Appliances', x: 60, y: 380, width: 180, height: 150 },
    { id: 'E', name: 'Accessories', x: 280, y: 380, width: 180, height: 150 },
    { id: 'F', name: 'Home Equipment', x: 500, y: 380, width: 180, height: 150 }
  ];

  return (
    <div className="w-full">
      <svg viewBox="0 0 800 600" className="w-full h-auto border rounded-lg bg-background">
        {/* Stock Area */}
        <rect x="50" y="50" width="700" height="100" fill="hsl(var(--muted))" stroke="hsl(var(--border))" strokeWidth="2" />
        <text x="400" y="100" textAnchor="middle" className="fill-foreground text-sm font-medium">
          Stock / Reception Area (20m x 10m)
        </text>

        {/* Aisles */}
        {aisles.map((aisle) => {
          const stockLevel = calculateAisleStock(aisle.id);
          return (
            <g key={aisle.id} onClick={() => handleAisleClick(aisle.id)} className="cursor-pointer">
              <rect
                x={aisle.x}
                y={aisle.y}
                width={aisle.width}
                height={aisle.height}
                fill={getAisleColor(stockLevel)}
                fillOpacity="0.3"
                stroke="hsl(var(--border))"
                strokeWidth="2"
                className="hover:opacity-80 transition-opacity"
              />
              <text
                x={aisle.x + aisle.width / 2}
                y={aisle.y + aisle.height / 2 - 15}
                textAnchor="middle"
                className="fill-foreground text-lg font-bold pointer-events-none"
              >
                Aisle {aisle.id}
              </text>
              <text
                x={aisle.x + aisle.width / 2}
                y={aisle.y + aisle.height / 2 + 10}
                textAnchor="middle"
                className="fill-muted-foreground text-sm pointer-events-none"
              >
                {aisle.name}
              </text>
              <circle
                cx={aisle.x + aisle.width - 20}
                cy={aisle.y + 20}
                r="8"
                fill={getAisleColor(stockLevel)}
                className="pointer-events-none"
              />
            </g>
          );
        })}

        {/* Legend */}
        <g transform="translate(650, 500)">
          <text x="0" y="0" className="fill-foreground text-xs font-bold">Legend:</text>
          <circle cx="5" cy="15" r="5" fill="#22c55e" />
          <text x="15" y="20" className="fill-foreground text-xs">Stock OK (&gt;10)</text>
          <circle cx="5" cy="35" r="5" fill="#f59e0b" />
          <text x="15" y="40" className="fill-foreground text-xs">Medium (5-10)</text>
          <circle cx="5" cy="55" r="5" fill="#ef4444" />
          <text x="15" y="60" className="fill-foreground text-xs">Low (&lt;5)</text>
        </g>
      </svg>
    </div>
  );
}
