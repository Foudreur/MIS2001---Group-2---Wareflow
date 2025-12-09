import React, { createContext, useState, useEffect, useContext, ReactNode } from 'react';
import io from 'socket.io-client';
import apiClient from '@/lib/api-client';
import { toast } from 'sonner';

interface Product {
  id: string;
  nom: string;
  code_barres: string;
  prix: number;
  stock_shelf: number;
  stock_back: number;
  position: string;
  marque: string;
  fournisseur: string;
}

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  salary: number;
  department: string;
}

interface Sale {
  id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  total_amount: number;
  employee_id: string;
  timestamp: string;
}

interface FinanceData {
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

interface AnalyticsData {
  sales: any[];
  stockMovements: any[];
  alerts: any[];
}

interface AppContextType {
  // One State to Rule Them All
  inventory: Product[];
  employees: Employee[];
  finance: FinanceData;
  analytics: AnalyticsData;
  
  // Helper functions for manual refresh
  refreshInventory: () => Promise<void>;
  refreshEmployees: () => Promise<void>;
  refreshFinance: () => Promise<void>;
  refreshAnalytics: () => Promise<void>;
}

export const AppContext = createContext<AppContextType | undefined>(undefined);

// Socket.io configuration - use dynamic host
const socket = io({
  transports: ['websocket', 'polling']
});

export const AppProvider = ({ children }: { children: ReactNode }) => {
  // One State to Rule Them All
  const [inventory, setInventory] = useState<Product[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [finance, setFinance] = useState<FinanceData>({
    revenue: 0,
    operatingCosts: 0,
    netIncome: 0,
    transactionsCount: 0,
    assets: { inventory: 0, cash: 0, equipment: 0 },
    liabilities: { salaries: 0, debts: 0 }
  });
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    sales: [],
    stockMovements: [],
    alerts: []
  });

  // 1. Initial Load (Get saved data from DB)
  useEffect(() => {
    const loadData = async () => {
      try {
        const [prodRes, empRes, finRes] = await Promise.all([
          apiClient.get('/products'),
          apiClient.get('/employees'),
          apiClient.get('/finance/summary')
        ]);
        
        setInventory(prodRes.data || []);
        setEmployees(empRes.data || []);
        setFinance(finRes.data || finance);
        
        console.log('[GLOBAL STATE] Initial data loaded successfully');
      } catch (error) {
        console.error('[GLOBAL STATE] Error loading initial data:', error);
        toast.error('Failed to load initial data');
      }
    };
    
    loadData();
  }, []);

  // 2. The Universal Real-Time Listeners
  useEffect(() => {
    // A. Product Changed? Update Inventory List
    socket.on('product:update', (updatedProduct: Product) => {
      setInventory(prev => prev.map(p => p.id === updatedProduct.id ? updatedProduct : p));
      // Also trigger a finance refresh because assets changed
      refreshFinance();
      toast.success(`Product updated: ${updatedProduct.nom}`);
    });

    socket.on('product:create', (newProduct: Product) => {
      setInventory(prev => [...prev, newProduct]);
      refreshFinance();
      toast.success(`New product added: ${newProduct.nom}`);
    });

    socket.on('product:delete', (deletedProduct: Product) => {
      setInventory(prev => prev.filter(p => p.id !== deletedProduct.id));
      refreshFinance();
      toast.warning(`Product deleted: ${deletedProduct.nom}`);
    });

    // B. Employee Changed? Update HR List
    socket.on('employee:update', (updatedEmp: Employee) => {
      setEmployees(prev => prev.map(e => e.id === updatedEmp.id ? updatedEmp : e));
      refreshFinance(); // Salary change = different expenses
      toast.success(`Employee updated: ${updatedEmp.first_name} ${updatedEmp.last_name}`);
    });

    socket.on('employee:create', (newEmployee: Employee) => {
      setEmployees(prev => [...prev, newEmployee]);
      refreshFinance();
      toast.success(`New employee added: ${newEmployee.first_name} ${newEmployee.last_name}`);
    });

    socket.on('employee:delete', (deletedEmployee: Employee) => {
      setEmployees(prev => prev.filter(e => e.id !== deletedEmployee.id));
      refreshFinance();
      toast.warning(`Employee deleted: ${deletedEmployee.first_name} ${deletedEmployee.last_name}`);
    });

    // C. Sale Happened? Update EVERYTHING
    socket.on('sale:create', (newSale: Sale) => {
      // Re-fetch complex data to be safe
      refreshInventory();
      refreshFinance();
      refreshAnalytics();
      toast.success(`Sale recorded: ${newSale.product_name} (${newSale.quantity} units)`);
    });

    // D. Finance Refresh Trigger
    socket.on('finance:refresh', () => {
      refreshFinance();
    });

    // E. Analytics Refresh Trigger
    socket.on('analytics:refresh', () => {
      refreshAnalytics();
    });

    // Socket connection events
    socket.on('connect', () => {
      console.log('[GLOBAL STATE] Socket connected');
      toast.success('Real-time synchronization active');
    });

    socket.on('disconnect', () => {
      console.log('[GLOBAL STATE] Socket disconnected');
      toast.error('Real-time synchronization lost');
    });

    socket.on('error', (error) => {
      console.error('[GLOBAL STATE] Socket error:', error);
      toast.error('Real-time synchronization error');
    });

    return () => {
      socket.off();
    };
  }, []);

  // Helper to re-fetch finance without reloading page
  const refreshFinance = async () => {
    try {
      const res = await apiClient.get('/finance/summary');
      setFinance(res.data || finance);
    } catch (error) {
      console.error('[GLOBAL STATE] Error refreshing finance:', error);
    }
  };

  const refreshInventory = async () => {
    try {
      const res = await apiClient.get('/products');
      setInventory(res.data || []);
    } catch (error) {
      console.error('[GLOBAL STATE] Error refreshing inventory:', error);
    }
  };

  const refreshEmployees = async () => {
    try {
      const res = await apiClient.get('/employees');
      setEmployees(res.data || []);
    } catch (error) {
      console.error('[GLOBAL STATE] Error refreshing employees:', error);
    }
  };

  const refreshAnalytics = async () => {
    try {
      // This would fetch analytics data from the server
      console.log('[GLOBAL STATE] Analytics refresh triggered');
      // Implement analytics data fetching when available
    } catch (error) {
      console.error('[GLOBAL STATE] Error refreshing analytics:', error);
    }
  };

  const contextValue: AppContextType = {
    inventory,
    employees,
    finance,
    analytics,
    refreshInventory,
    refreshEmployees,
    refreshFinance,
    refreshAnalytics,
  };

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

// Custom hook for easy access
export const useGlobalState = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useGlobalState must be used within an AppProvider');
  }
  return context;
};