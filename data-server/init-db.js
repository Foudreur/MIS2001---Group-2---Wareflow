const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'flowforge.db');

console.log('Initializing database...');

// Créer la base de données
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
    return;
  }
  
  console.log('Connected to SQLite database');
  
  // Table des produits
  db.run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL,
    code_barres TEXT UNIQUE NOT NULL,
    prix REAL NOT NULL,
    dimensions TEXT,
    marque TEXT,
    fournisseur TEXT,
    description TEXT,
    position TEXT,
    stock_shelf INTEGER DEFAULT 0,
    stock_back INTEGER DEFAULT 0,
    autres_details TEXT,
    facing INTEGER DEFAULT 5,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`, (err) => {
    if (err) {
      console.error('Error creating products table:', err.message);
    } else {
      console.log('Products table created/verified');
    }
  });
  
  // Table des employés
  db.run(`CREATE TABLE IF NOT EXISTS employees (
    id TEXT PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL,
    role_title TEXT,
    department TEXT,
    salary REAL DEFAULT 0,
    hire_date TEXT,
    schedule TEXT,
    vacation_days INTEGER DEFAULT 22,
    used_vacation_days INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`, (err) => {
    if (err) {
      console.error('Error creating employees table:', err.message);
    } else {
      console.log('Employees table created/verified');
    }
  });
  
  // Table des ventes
  db.run(`CREATE TABLE IF NOT EXISTS sales (
    id TEXT PRIMARY KEY,
    product_id INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    total_amount REAL NOT NULL,
    employee_id TEXT,
    customer_name TEXT,
    sale_type TEXT DEFAULT 'retail',
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products (id),
    FOREIGN KEY (employee_id) REFERENCES employees (id)
  )`, (err) => {
    if (err) {
      console.error('Error creating sales table:', err.message);
    } else {
      console.log('Sales table created/verified');
    }
  });
  
  // Table des mouvements de stock
  db.run(`CREATE TABLE IF NOT EXISTS stock_movements (
    id TEXT PRIMARY KEY,
    product_id INTEGER NOT NULL,
    movement_type TEXT NOT NULL, -- 'in', 'out', 'adjustment', 'transfer'
    quantity INTEGER NOT NULL,
    previous_quantity INTEGER,
    new_quantity INTEGER,
    reason TEXT,
    employee_id TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products (id),
    FOREIGN KEY (employee_id) REFERENCES employees (id)
  )`, (err) => {
    if (err) {
      console.error('Error creating stock_movements table:', err.message);
    } else {
      console.log('Stock movements table created/verified');
    }
  });
  
  // Table des commandes fournisseurs
  db.run(`CREATE TABLE IF NOT EXISTS supplier_orders (
    id TEXT PRIMARY KEY,
    supplier_name TEXT NOT NULL,
    product_id INTEGER,
    product_name TEXT,
    quantity INTEGER NOT NULL,
    unit_price REAL,
    total_amount REAL,
    status TEXT DEFAULT 'pending', -- 'pending', 'ordered', 'received', 'cancelled'
    order_date TEXT,
    expected_delivery TEXT,
    actual_delivery TEXT,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products (id)
  )`, (err) => {
    if (err) {
      console.error('Error creating supplier_orders table:', err.message);
    } else {
      console.log('Supplier orders table created/verified');
    }
  });
  
  // Table des écritures comptables
  db.run(`CREATE TABLE IF NOT EXISTS accounting_entries (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL, -- 'revenue', 'expense', 'asset', 'liability', 'equity'
    category TEXT NOT NULL,
    amount REAL NOT NULL,
    description TEXT,
    reference_id TEXT, -- lien avec sale_id, supplier_order_id, etc.
    reference_type TEXT,
    employee_id TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employee_id) REFERENCES employees (id)
  )`, (err) => {
    if (err) {
      console.error('Error creating accounting_entries table:', err.message);
    } else {
      console.log('Accounting entries table created/verified');
    }
  });
  
  // Table des alertes de stock
  db.run(`CREATE TABLE IF NOT EXISTS stock_alerts (
    id TEXT PRIMARY KEY,
    product_id INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    alert_type TEXT NOT NULL, -- 'low_stock', 'out_of_stock', 'expiring'
    threshold INTEGER,
    current_quantity INTEGER,
    priority TEXT DEFAULT 'medium', -- 'low', 'medium', 'high', 'critical'
    acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_by TEXT,
    acknowledged_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products (id),
    FOREIGN KEY (acknowledged_by) REFERENCES employees (id)
  )`, (err) => {
    if (err) {
      console.error('Error creating stock_alerts table:', err.message);
    } else {
      console.log('Stock alerts table created/verified');
    }
  });
  
  // Table des logs de synchronisation
  db.run(`CREATE TABLE IF NOT EXISTS sync_logs (
    id TEXT PRIMARY KEY,
    table_name TEXT NOT NULL,
    record_id TEXT NOT NULL,
    operation TEXT NOT NULL, -- 'create', 'update', 'delete'
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    client_id TEXT,
    details TEXT
  )`, (err) => {
    if (err) {
      console.error('Error creating sync_logs table:', err.message);
    } else {
      console.log('Sync logs table created/verified');
    }
  });
  
  console.log('Database initialization completed');
  
  // Fermer la base de données
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err.message);
    } else {
      console.log('Database connection closed');
    }
  });
});