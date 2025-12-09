import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart, Package, Calendar } from 'lucide-react';
import { PRODUCTS } from '@/data/products';

interface FinanceSummary {
  revenue: number;
  operatingCosts: number;
  netIncome: number;
  transactionsCount: number;
  assets: {
    inventory: number;
    cash: number;
    equipment: number;
  };
  liabilities: {
    salaries: number;
    debts: number;
  };
}

const Accounting = () => {
  const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'year'>('day');
  const [finance, setFinance] = useState<FinanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Use mock finance data directly
  useEffect(() => {
    setLoading(true);
    
    // Use mock data directly without API call
    const mockFinanceData = {
      revenue: 125000,
      operatingCosts: 85000,
      netIncome: 40000,
      transactionsCount: 350,
      assets: {
        inventory: 75000,
        cash: 187500,
        equipment: 150000
      },
      liabilities: {
        salaries: 25000,
        debts: 25000
      }
    };
    
    setFinance(mockFinanceData);
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading Financial Data...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error && !finance) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center text-red-500">
            <p className="text-lg font-medium mb-2">Error Loading Financial Data</p>
            <p className="text-sm">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!finance) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <p className="text-muted-foreground">No financial data available</p>
          </div>
        </div>
      </div>
    );
  }

  const profitMargin = ((finance.netIncome / finance.revenue) * 100).toFixed(1);
  const isPositive = finance.netIncome > 0;

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Accounting & Finance</h1>
        <p className="text-muted-foreground mt-1">Financial report and performance analysis</p>
      </div>

      {/* Period Selector */}
      <Tabs value={period} onValueChange={(v) => setPeriod(v as any)} className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-4">
          <TabsTrigger value="day">Day</TabsTrigger>
          <TabsTrigger value="week">Week</TabsTrigger>
          <TabsTrigger value="month">Month</TabsTrigger>
          <TabsTrigger value="year">Year</TabsTrigger>
        </TabsList>

        <TabsContent value={period} className="space-y-6">
          {/* KPIs */}
          <div className="grid md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Revenue
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{finance.revenue.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</div>
                <p className="text-xs text-success flex items-center gap-1 mt-1">
                  <TrendingUp className="h-3 w-3" />
                  +12.5% vs previous period
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  Operating Costs
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{finance.operatingCosts.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</div>
                <p className="text-xs text-muted-foreground mt-1">Purchases, salaries, expenses</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  {isPositive ? (
                    <TrendingUp className="h-4 w-4 text-success" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-destructive" />
                  )}
                  Net Income
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${isPositive ? 'text-success' : 'text-destructive'}`}>
                  {finance.netIncome.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Margin: {profitMargin}%</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4" />
                  Transactions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{finance.transactionsCount}</div>
                <p className="text-xs text-muted-foreground mt-1">Total transactions processed</p>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Reports */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Income Statement</CardTitle>
                <CardDescription>Revenue and expense details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-center p-3 bg-accent rounded-lg">
                    <span className="font-medium">Product Sales</span>
                    <span className="font-bold text-success">+{Math.round(finance.revenue * 0.85).toLocaleString()}€</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-accent rounded-lg">
                    <span className="font-medium">Services & Delivery</span>
                    <span className="font-bold text-success">+{Math.round(finance.revenue * 0.1).toLocaleString()}€</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-accent rounded-lg">
                    <span className="font-medium">Other Revenue</span>
                    <span className="font-bold text-success">+{Math.round(finance.revenue * 0.05).toLocaleString()}€</span>
                  </div>
                </div>

                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between items-center p-3 bg-destructive/10 rounded-lg">
                    <span className="font-medium">Merchandise Purchases</span>
                    <span className="font-bold text-destructive">-{Math.round(finance.operatingCosts * 0.6).toLocaleString()}€</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-destructive/10 rounded-lg">
                    <span className="font-medium">Salaries & Benefits</span>
                    <span className="font-bold text-destructive">-{Math.round(finance.operatingCosts * 0.25).toLocaleString()}€</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-destructive/10 rounded-lg">
                    <span className="font-medium">Fixed Costs</span>
                    <span className="font-bold text-destructive">-{Math.round(finance.operatingCosts * 0.15).toLocaleString()}€</span>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <div className="flex justify-between items-center p-4 bg-primary/10 rounded-lg">
                    <span className="font-bold text-lg">Net Income</span>
                    <span className={`font-bold text-xl ${isPositive ? 'text-success' : 'text-destructive'}`}>
                      {isPositive ? '+' : ''}
                      {finance.netIncome.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Balance Sheet</CardTitle>
                <CardDescription>Store assets and liabilities</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-3 text-success">ASSETS</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between p-2 border-b">
                      <span>Merchandise Inventory</span>
                      <span className="font-bold">{Math.round(finance.assets.inventory).toLocaleString()}€</span>
                    </div>
                    <div className="flex justify-between p-2 border-b">
                      <span>Equipment & Materials</span>
                      <span className="font-bold">150 000€</span>
                    </div>
                    <div className="flex justify-between p-2 border-b">
                      <span>Cash</span>
                      <span className="font-bold">{Math.round(finance.assets.cash).toLocaleString()}€</span>
                    </div>
                    <div className="flex justify-between p-3 bg-success/10 rounded-lg font-bold">
                      <span>Total Assets</span>
                      <span>{(finance.assets.inventory + 150000 + finance.assets.cash).toLocaleString()}€</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4">
                  <h3 className="font-semibold mb-3 text-warning">LIABILITIES</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between p-2 border-b">
                      <span>Share Capital</span>
                      <span className="font-bold">500 000€</span>
                    </div>
                    <div className="flex justify-between p-2 border-b">
                      <span>Supplier Debts</span>
                      <span className="font-bold">{Math.round(finance.liabilities.salaries).toLocaleString()}€</span>
                    </div>
                    <div className="flex justify-between p-2 border-b">
                      <span>Other Debts</span>
                      <span className="font-bold">25 000€</span>
                    </div>
                    <div className="flex justify-between p-3 bg-warning/10 rounded-lg font-bold">
                      <span>Total Liabilities</span>
                      <span>{(500000 + finance.liabilities.salaries + 25000).toLocaleString()}€</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Top Products */}
          <Card>
            <CardHeader>
              <CardTitle>Top 10 Products by Revenue</CardTitle>
              <CardDescription>Best performing products of the period</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {PRODUCTS.slice(0, 10).map((product, index) => {
                  const revenue = Math.round(product.price * product.stock.shelf * 0.3);
                  const percentage = ((revenue / finance.revenue) * 100).toFixed(1);
                  return (
                    <div key={product.id} className="flex items-center gap-4">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 font-bold">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium">{product.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {Math.floor(product.stock.shelf * 0.3)} units sold
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold">{revenue.toLocaleString()}€</div>
                        <div className="text-sm text-muted-foreground">{percentage}% of revenue</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Accounting;
