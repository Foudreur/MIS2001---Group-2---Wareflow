import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Filter, Calendar, TrendingUp, Package, Users, DollarSign, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

const Reports = () => {
  const [selectedPeriod, setSelectedPeriod] = useState<'today' | 'week' | 'month' | 'year'>('month');
  const [loading, setLoading] = useState(false);

  const mockReportData = {
    sales: {
      total: 12540,
      growth: 12.5,
      transactions: 89
    },
    inventory: {
      totalValue: 85420,
      lowStockItems: 7,
      outOfStock: 2
    },
    employees: {
      active: 12,
      performance: 94.2
    }
  };

  const handleDownloadReport = async (type: string) => {
    setLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      toast.success(`${type} report downloaded successfully`);
    } catch (error) {
      toast.error('Failed to download report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Reports & Analytics</h1>
          <p className="text-muted-foreground mt-1">
            Generate and analyze business performance reports
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Filter className="mr-2 h-4 w-4" />
            Filters
          </Button>
          <Button variant="outline">
            <Calendar className="mr-2 h-4 w-4" />
            {selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)}
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{mockReportData.sales.total.toLocaleString()}€</div>
            <div className="flex items-center text-xs text-green-600">
              <TrendingUp className="h-3 w-3 mr-1" />
              +{mockReportData.sales.growth}% vs last period
            </div>
            <p className="text-xs text-muted-foreground mt-1">{mockReportData.sales.transactions} transactions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inventory Value</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{mockReportData.inventory.totalValue.toLocaleString()}€</div>
            <div className="flex items-center text-xs text-amber-600">
              <AlertCircle className="h-3 w-3 mr-1" />
              {mockReportData.inventory.lowStockItems} low stock items
            </div>
            <p className="text-xs text-muted-foreground mt-1">{mockReportData.inventory.outOfStock} out of stock</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Employee Performance</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{mockReportData.employees.performance}%</div>
            <div className="text-xs text-muted-foreground">Average performance score</div>
            <p className="text-xs text-muted-foreground mt-1">{mockReportData.employees.active} active employees</p>
          </CardContent>
        </Card>
      </div>

      {/* Report Types */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Sales Report</CardTitle>
            <CardDescription>Detailed sales analysis by product and category</CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              className="w-full" 
              onClick={() => handleDownloadReport('Sales')}
              disabled={loading}
            >
              <Download className="mr-2 h-4 w-4" />
              Download CSV
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Inventory Report</CardTitle>
            <CardDescription>Stock levels, movements, and turnover rates</CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              className="w-full" 
              onClick={() => handleDownloadReport('Inventory')}
              disabled={loading}
            >
              <Download className="mr-2 h-4 w-4" />
              Download CSV
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Employee Report</CardTitle>
            <CardDescription>Performance metrics and attendance records</CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              className="w-full" 
              onClick={() => handleDownloadReport('Employee')}
              disabled={loading}
            >
              <Download className="mr-2 h-4 w-4" />
              Download CSV
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Financial Report</CardTitle>
            <CardDescription>Revenue, expenses, and profit analysis</CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              className="w-full" 
              onClick={() => handleDownloadReport('Financial')}
              disabled={loading}
            >
              <Download className="mr-2 h-4 w-4" />
              Download PDF
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Stock Alerts</CardTitle>
            <CardDescription>Low stock notifications and reorder recommendations</CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              className="w-full" 
              onClick={() => handleDownloadReport('Stock Alerts')}
              disabled={loading}
            >
              <Download className="mr-2 h-4 w-4" />
              Download Report
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Customer Analytics</CardTitle>
            <CardDescription>Customer behavior and purchase patterns</CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              className="w-full" 
              onClick={() => handleDownloadReport('Customer Analytics')}
              disabled={loading}
            >
              <Download className="mr-2 h-4 w-4" />
              Download Report
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Reports;