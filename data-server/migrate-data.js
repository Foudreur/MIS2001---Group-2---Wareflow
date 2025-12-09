const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const dbPath = path.join(__dirname, 'flowforge.db');

// Données existantes (simulées depuis vos fichiers)
const existingProducts = [
  {
    id: 1, nom: "Smartphone NeoX", code_barres: "1234567890123", prix: 599,
    dimensions: "15x7x0.8", marque: "TechNova", 
    fournisseur: "ElectroSupply (Paris, FR)", description: "6.5\" Display, 128GB, 5G",
    position: "Aisle A, Row 1, Shelf 2, Center", stock_shelf: 20, stock_back: 50,
    autres_details: "Weight: 180g, Warranty: 2 years", facing: 5
  }
  // ... (je vais migrer un échantillon pour la démonstration)
];

const existingEmployees = [
  {
    id: '1', first_name: 'Gabriel', last_name: 'Dupont',
    email: 'gabrieldupont@wareflow.com', role: 'director',
    role_title: 'General Director', department: 'Management',
    salary: 5000, hire_date: '2020-01-15', schedule: 'Mon-Fri 9am-6pm',
    vacation_days: 30, used_vacation_days: 5
  }
  // ... (je vais migrer un échantillon)
];

console.log('Starting data migration...');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
    return;
  }
  
  console.log('Connected to SQLite database for migration');
  
  // Migrer les produits
  console.log('Migrating products...');
  existingProducts.forEach(product => {
    db.run(
      `INSERT OR REPLACE INTO products (
        id, nom, code_barres, prix, dimensions, marque, 
        fournisseur, description, position, stock_shelf, stock_back, 
        autres_details, facing
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        product.id, product.nom, product.code_barres, product.prix,
        product.dimensions, product.marque, product.fournisseur,
        product.description, product.position, product.stock_shelf,
        product.stock_back, product.autres_details, product.facing
      ],
      function(err) {
        if (err) {
          console.error('Error migrating product:', err.message);
        } else {
          console.log(`✓ Product migrated: ${product.nom}`);
        }
      }
    );
  });
  
  // Migrer les employés
  console.log('Migrating employees...');
  existingEmployees.forEach(employee => {
    db.run(
      `INSERT OR REPLACE INTO employees (
        id, first_name, last_name, email, role, role_title,
        department, salary, hire_date, schedule, vacation_days, used_vacation_days
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        employee.id, employee.first_name, employee.last_name, employee.email,
        employee.role, employee.role_title, employee.department,
        employee.salary, employee.hire_date, employee.schedule,
        employee.vacation_days, employee.used_vacation_days
      ],
      function(err) {
        if (err) {
          console.error('Error migrating employee:', err.message);
        } else {
          console.log(`✓ Employee migrated: ${employee.first_name} ${employee.last_name}`);
        }
      }
    );
  });
  
  // Ajouter quelques données de test
  console.log('Adding sample sales data...');
  
  // Vente d'exemple
  const sampleSale = {
    id: uuidv4(),
    product_id: 1,
    product_name: "Smartphone NeoX",
    quantity: 2,
    unit_price: 599,
    total_amount: 1198,
    employee_id: '1',
    customer_name: "Test Customer",
    sale_type: "retail"
  };
  
  db.run(
    `INSERT INTO sales (
      id, product_id, product_name, quantity, unit_price,
      total_amount, employee_id, customer_name, sale_type
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      sampleSale.id, sampleSale.product_id, sampleSale.product_name,
      sampleSale.quantity, sampleSale.unit_price, sampleSale.total_amount,
      sampleSale.employee_id, sampleSale.customer_name, sampleSale.sale_type
    ],
    function(err) {
      if (err) {
        console.error('Error adding sample sale:', err.message);
      } else {
        console.log('✓ Sample sale created');
      }
    }
  );
  
  // Fermer la base de données après un délai
  setTimeout(() => {
    db.close((err) => {
      if (err) {
        console.error('Error closing database:', err.message);
      } else {
        console.log('Data migration completed successfully!');
        console.log('Database connection closed');
      }
    });
  }, 2000);
});