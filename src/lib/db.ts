import Dexie, { Table } from 'dexie';

export interface Product {
  id?: number;
  name: string;
  description: string;
  category: string;
  price: number;
  cost: number;
  currentStock: number;
  threshold: number;
  sku: string;
  barcode?: string;
  supplier: string;
  stock?: {
    shelf: number;
    warehouse: number;
  };
  lastUpdated: string;
}

export interface Employee {
  id?: number;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  roleTitle: string;
  department: string;
  phone?: string;
  hireDate: string;
  salary: number;
  status: 'active' | 'inactive';
  password?: string;
  schedule?: string;
  vacationDays?: number;
  usedVacationDays?: number;
}

export interface Sale {
  id?: number;
  productId: number;
  productName: string;
  quantity: number;
  price: number;
  total: number;
  timestamp: string;
  cashier: string;
  paymentMethod: string;
}

export interface StockMovement {
  id?: number;
  productId: number;
  productName: string;
  type: 'in' | 'out';
  quantity: number;
  reason: string;
  timestamp: string;
  user: string;
}

export interface Delivery {
  id?: number;
  productId: number;
  productName: string;
  quantity: number;
  supplier: string;
  status: 'pending' | 'delivered' | 'cancelled';
  expectedDate: string;
  actualDate?: string;
  notes?: string;
}

export interface AccountingEntry {
  id?: number;
  type: 'revenue' | 'expense';
  amount: number;
  description: string;
  category: string;
  timestamp: string;
  reference?: string;
}

export interface VacationRequest {
  id?: number;
  employeeId: number;
  employeeName: string;
  startDate: string;
  endDate: string;
  status: 'pending' | 'approved' | 'rejected';
  reason: string;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface SupplierOrder {
  id?: number;
  productId: number;
  productName: string;
  quantity: number;
  supplier: string;
  status: 'ordered' | 'shipped' | 'delivered' | 'cancelled';
  orderDate: string;
  expectedDate: string;
  actualDate?: string;
  cost: number;
}

export interface ScanHistory {
  id?: number;
  productId: number;
  productName: string;
  barcode: string;
  timestamp: string;
  user: string;
  location: string;
}

export interface StockAlert {
  id?: number;
  productId: number;
  productName: string;
  currentStock: number;
  threshold: number;
  alertType: 'critical' | 'out_of_stock' | 'unusual_depletion';
  acknowledged: boolean;
  timestamp: string;
}

class FlowForgeDatabase extends Dexie {
  products!: Table<Product>;
  employees!: Table<Employee>;
  sales!: Table<Sale>;
  stockMovements!: Table<StockMovement>;
  deliveries!: Table<Delivery>;
  accountingEntries!: Table<AccountingEntry>;
  vacationRequests!: Table<VacationRequest>;
  supplierOrders!: Table<SupplierOrder>;
  scanHistory!: Table<ScanHistory>;
  stockAlerts!: Table<StockAlert>;

  constructor() {
    super('FlowForgeDatabase');
    
    this.version(1).stores({
      products: '++id, name, category, currentStock, threshold',
      employees: '++id, name, email, role, department, status',
      sales: '++id, productId, productName, timestamp',
      stockMovements: '++id, productId, productName, type, timestamp',
      deliveries: '++id, productId, productName, status, expectedDate',
      accountingEntries: '++id, type, category, timestamp',
      vacationRequests: '++id, employeeId, employeeName, status, startDate',
      supplierOrders: '++id, productId, productName, status, orderDate',
      scanHistory: '++id, productId, productName, timestamp, barcode',
      stockAlerts: '++id, productId, productName, alertType, acknowledged, timestamp'
    });
  }

  async initializeWithSampleData() {
    // Check if database already has data
    const productCount = await this.products.count();
    if (productCount > 0) {
      return; // Database already initialized
    }

    // Sample products
    await this.products.bulkAdd([
      {
        name: 'iPhone 15 Pro',
        description: 'Latest Apple smartphone with advanced camera system',
        category: 'Electronics',
        price: 999,
        cost: 750,
        currentStock: 25,
        threshold: 10,
        sku: 'APL-IP15P-256',
        barcode: '1234567890123',
        supplier: 'Apple Inc.',
        stock: { shelf: 15, warehouse: 10 },
        lastUpdated: new Date().toISOString()
      },
      {
        name: 'Samsung Galaxy S24',
        description: 'Flagship Android smartphone with AI features',
        category: 'Electronics',
        price: 899,
        cost: 680,
        currentStock: 18,
        threshold: 8,
        sku: 'SAM-GS24-256',
        barcode: '1234567890124',
        supplier: 'Samsung Electronics',
        stock: { shelf: 12, warehouse: 6 },
        lastUpdated: new Date().toISOString()
      },
      {
        name: 'MacBook Air M3',
        description: 'Lightweight laptop with M3 chip',
        category: 'Computers',
        price: 1299,
        cost: 950,
        currentStock: 12,
        threshold: 5,
        sku: 'APL-MBA-M3-13',
        barcode: '1234567890125',
        supplier: 'Apple Inc.',
        stock: { shelf: 8, warehouse: 4 },
        lastUpdated: new Date().toISOString()
      },
      {
        name: 'Dell XPS 13',
        description: 'Premium ultrabook with InfinityEdge display',
        category: 'Computers',
        price: 1199,
        cost: 850,
        currentStock: 8,
        threshold: 4,
        sku: 'DEL-XPS13-9320',
        barcode: '1234567890126',
        supplier: 'Dell Technologies',
        stock: { shelf: 6, warehouse: 2 },
        lastUpdated: new Date().toISOString()
      },
      {
        name: 'AirPods Pro',
        description: 'Wireless earbuds with noise cancellation',
        category: 'Audio',
        price: 249,
        cost: 180,
        currentStock: 45,
        threshold: 15,
        sku: 'APL-AIRP-PRO2',
        barcode: '1234567890127',
        supplier: 'Apple Inc.',
        stock: { shelf: 30, warehouse: 15 },
        lastUpdated: new Date().toISOString()
      },
      {
        name: 'Sony WH-1000XM5',
        description: 'Premium noise-canceling headphones',
        category: 'Audio',
        price: 399,
        cost: 280,
        currentStock: 22,
        threshold: 8,
        sku: 'SON-WH1000XM5',
        barcode: '1234567890128',
        supplier: 'Sony Corporation',
        stock: { shelf: 15, warehouse: 7 },
        lastUpdated: new Date().toISOString()
      },
      {
        name: 'iPad Air',
        description: 'Powerful tablet for work and creativity',
        category: 'Tablets',
        price: 599,
        cost: 420,
        currentStock: 15,
        threshold: 6,
        sku: 'APL-IPAIR-5',
        barcode: '1234567890129',
        supplier: 'Apple Inc.',
        stock: { shelf: 10, warehouse: 5 },
        lastUpdated: new Date().toISOString()
      },
      {
        name: 'Samsung Tab S9',
        description: 'Premium Android tablet with S Pen',
        category: 'Tablets',
        price: 799,
        cost: 550,
        currentStock: 10,
        threshold: 4,
        sku: 'SAM-TABS9-11',
        barcode: '1234567890130',
        supplier: 'Samsung Electronics',
        stock: { shelf: 7, warehouse: 3 },
        lastUpdated: new Date().toISOString()
      },
      {
        name: 'Apple Watch Series 9',
        description: 'Advanced smartwatch with health monitoring',
        category: 'Wearables',
        price: 399,
        cost: 280,
        currentStock: 30,
        threshold: 12,
        sku: 'APL-AW9-45',
        barcode: '1234567890131',
        supplier: 'Apple Inc.',
        stock: { shelf: 20, warehouse: 10 },
        lastUpdated: new Date().toISOString()
      },
      {
        name: 'Google Pixel Watch 2',
        description: 'Smartwatch with Fitbit integration',
        category: 'Wearables',
        price: 349,
        cost: 240,
        currentStock: 18,
        threshold: 7,
        sku: 'GOO-PW2-41',
        barcode: '1234567890132',
        supplier: 'Google LLC',
        stock: { shelf: 12, warehouse: 6 },
        lastUpdated: new Date().toISOString()
      }
    ]);

    // Sample employees with passwords
    await this.employees.bulkAdd([
      {
        firstName: 'Guest',
        lastName: '',
        email: 'guest@wareflow.com',
        role: 'director',
        roleTitle: 'Guest Director',
        department: 'Guest',
        phone: '+1-555-0000',
        hireDate: '2023-01-01',
        salary: 0,
        status: 'active',
        password: 'guest123',
        schedule: 'Full Access',
        vacationDays: 0,
        usedVacationDays: 0
      },
      {
        firstName: 'Gabriel',
        lastName: 'Dupont',
        email: 'gabrieldupont@wareflow.com',
        role: 'director',
        roleTitle: 'General Director',
        department: 'Management',
        phone: '+1-555-0101',
        hireDate: '2020-01-15',
        salary: 5000,
        status: 'active',
        password: 'wareflow123',
        schedule: 'Mon-Fri 9am-6pm',
        vacationDays: 30,
        usedVacationDays: 5
      },
      {
        firstName: 'Sophie',
        lastName: 'Martin',
        email: 'sophie.martin@wareflow.com',
        role: 'manager',
        roleTitle: 'Sales & Training Manager',
        department: 'Sales',
        phone: '+1-555-0102',
        hireDate: '2020-03-01',
        salary: 3000,
        status: 'active',
        password: 'wareflow123',
        schedule: 'Mon-Sat 9am-7pm',
        vacationDays: 25,
        usedVacationDays: 8
      },
      {
        firstName: 'Pierre',
        lastName: 'Leclerc',
        email: 'pierre.leclerc@wareflow.com',
        role: 'manager',
        roleTitle: 'Logistics & Stock Manager',
        department: 'Logistics',
        phone: '+1-555-0103',
        hireDate: '2020-04-10',
        salary: 3000,
        status: 'active',
        password: 'wareflow123',
        schedule: 'Mon-Sat 8am-6pm',
        vacationDays: 25,
        usedVacationDays: 10
      },
      {
        firstName: 'Emma',
        lastName: 'Rousseau',
        email: 'emma.rousseau@wareflow.com',
        role: 'cashier',
        roleTitle: 'Cashier',
        department: 'Sales',
        phone: '+1-555-0104',
        hireDate: '2021-06-01',
        salary: 1800,
        status: 'active',
        password: 'wareflow123',
        schedule: 'Mon-Sat 9am-8pm (rotation)',
        vacationDays: 22,
        usedVacationDays: 9
      }
    ]);

    // Sample scan history data (last 30 days)
    const scanHistoryData = [];
    const now = new Date();
    
    // Generate scan data for the last 30 days
    for (let i = 0; i < 30; i++) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      
      // Generate 5-15 scans per day
      const scansPerDay = Math.floor(Math.random() * 11) + 5;
      
      for (let j = 0; j < scansPerDay; j++) {
        const productId = Math.floor(Math.random() * 10) + 1; // Products have IDs 1-10
        const scanType = Math.random() > 0.3 ? 'qr' : 'rfid'; // 70% QR, 30% RFID
        
        // Create timestamp with random time during business hours (9am-6pm)
        const scanTime = new Date(date);
        scanTime.setHours(9 + Math.floor(Math.random() * 9), Math.floor(Math.random() * 60), 0);
        
        scanHistoryData.push({
          productId,
          productName: `Product ${productId}`,
          barcode: `1234567890${120 + productId}`,
          timestamp: scanTime.toISOString(),
          user: ['Gabriel', 'Sophie', 'Pierre', 'Emma'][Math.floor(Math.random() * 4)],
          location: ['Cashier', 'Inventory', 'Stockroom'][Math.floor(Math.random() * 3)],
          scanType,
          quantity: 1
        });
      }
    }
    
    await this.scanHistory.bulkAdd(scanHistoryData);

    console.log('📊 Database initialized with sample data');
  }
}

export const db = new FlowForgeDatabase();

// Function to reinitialize database (used for reset)
export const initializeDatabase = async () => {
  try {
    // Clear all tables
    await Promise.all([
      db.products.clear(),
      db.employees.clear(),
      db.sales.clear(),
      db.stockMovements.clear(),
      db.deliveries.clear(),
      db.accountingEntries.clear(),
      db.vacationRequests.clear(),
      db.supplierOrders.clear(),
      db.scanHistory.clear(),
      db.stockAlerts.clear()
    ]);
    
    // Reinitialize with sample data
    await db.initializeWithSampleData();
    console.log('🔄 Database reinitialized successfully');
  } catch (error) {
    console.error('❌ Error reinitializing database:', error);
    throw error;
  }
};

// Initialize database on app startup
db.initializeWithSampleData().catch(console.error);