import { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Package, Scan, AlertTriangle } from 'lucide-react';
import { useScanHistory, useProducts, useStockAlerts } from '@/hooks/useDatabase';

export default function Analytics() {
  const scanHistory = useScanHistory(undefined, 30);
  const products = useProducts();
  const alerts = useStockAlerts(false);

  const scanStats = useMemo(() => {
    if (!scanHistory || !products) return null;

    // Calculate scan frequency per product
    const productScans = scanHistory.reduce((acc, scan) => {
      if (!acc[scan.productId]) {
        acc[scan.productId] = { count: 0, qr: 0, rfid: 0 };
      }
      acc[scan.productId].count += scan.quantity;
      if (scan.scanType === 'qr') acc[scan.productId].qr += scan.quantity;
      else acc[scan.productId].rfid += scan.quantity;
      return acc;
    }, {} as Record<number, { count: number; qr: number; rfid: number }>);

    // Get top 10 products
    const topProducts = Object.entries(productScans)
      .map(([productId, data]) => {
        const product = products.find(p => p.id === Number(productId));
        return {
          name: product?.name || 'Unknown',
          scans: data.count,
          qr: data.qr,
          rfid: data.rfid,
        };
      })
      .sort((a, b) => b.scans - a.scans)
      .slice(0, 10);

    // Calculate daily scan trends
    const dailyScans = scanHistory.reduce((acc, scan) => {
      const date = scan.timestamp.toISOString().split('T')[0];
      if (!acc[date]) {
        acc[date] = { date, qr: 0, rfid: 0, total: 0 };
      }
      acc[date].total += scan.quantity;
      if (scan.scanType === 'qr') acc[date].qr += scan.quantity;
      else acc[date].rfid += scan.quantity;
      return acc;
    }, {} as Record<string, { date: string; qr: number; rfid: number; total: number }>);

    const trendData = Object.values(dailyScans).sort((a, b) => 
      a.date.localeCompare(b.date)
    );

    // Scan type distribution
    const scanTypeData = [
      { name: 'QR Code', value: scanHistory.filter(s => s.scanType === 'qr').length },
      { name: 'RFID', value: scanHistory.filter(s => s.scanType === 'rfid').length },
    ];

    return {
      topProducts,
      trendData,
      scanTypeData,
      totalScans: scanHistory.length,
      averageScansPerDay: trendData.length > 0 ? Math.round(scanHistory.length / trendData.length) : 0,
    };
  }, [scanHistory, products]);

  const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))'];

  if (!scanStats) {
    return (
      <div className="p-8">
        <div className="text-center text-muted-foreground">Loading analytics...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Scan Analytics</h1>
        <p className="text-muted-foreground">
          Track scan frequency, identify best-sellers, and monitor trends (Last 30 days)
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Scans</CardTitle>
            <Scan className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{scanStats.totalScans}</div>
            <p className="text-xs text-muted-foreground">Last 30 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Scans/Day</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{scanStats.averageScansPerDay}</div>
            <p className="text-xs text-muted-foreground">Daily average</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Best Seller</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{scanStats.topProducts[0]?.name || 'N/A'}</div>
            <p className="text-xs text-muted-foreground">
              {scanStats.topProducts[0]?.scans || 0} scans
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{alerts?.length || 0}</div>
            <p className="text-xs text-muted-foreground">Stock alerts</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top 10 Products by Scans</CardTitle>
            <CardDescription>Most frequently scanned items</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={scanStats.topProducts}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="qr" stackId="a" fill={COLORS[0]} name="QR Scans" />
                <Bar dataKey="rfid" stackId="a" fill={COLORS[1]} name="RFID Scans" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Scan Type Distribution</CardTitle>
            <CardDescription>QR vs RFID usage</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={scanStats.scanTypeData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {scanStats.scanTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Daily Scan Trends</CardTitle>
            <CardDescription>Scan frequency over the last 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={scanStats.trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="qr" stroke={COLORS[0]} name="QR Scans" />
                <Line type="monotone" dataKey="rfid" stroke={COLORS[1]} name="RFID Scans" />
                <Line type="monotone" dataKey="total" stroke="hsl(var(--accent))" name="Total Scans" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
