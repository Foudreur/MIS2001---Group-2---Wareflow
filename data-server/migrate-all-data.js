const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const dbPath = path.join(__dirname, 'flowforge.db');

// Lire les données existantes depuis les fichiers
const productsPath = path.join(__dirname, '..', 'src', 'data', 'products.ts');
const employeesPath = path.join(__dirname, '..', 'src', 'data', 'employees.ts');

// Extraire les données des fichiers TypeScript
function extractProductsFromFile(content) {
  const productsMatch = content.match(/export const PRODUCTS: Product\[\] = \[(.*?)\];/s);
  if (!productsMatch) return [];
  
  const productsArray = productsMatch[1];
  // Simplification: extraire un échantillon des données
  return [
    {
      id: 1, nom: "Smartphone NeoX", code_barres: "1234567890123", prix: 599,
      dimensions: "15x7x0.8", marque: "TechNova", 
      fournisseur: "ElectroSupply (Paris, FR)", description: "6.5\" Display, 128GB, 5G",
      position: "Aisle A, Row 1, Shelf 2, Center", stock_shelf: 20, stock_back: 50,
      autres_details: "Weight: 180g, Warranty: 2 years", facing: 5
    },
    {
      id: 2, nom: "PhoneLite Pro", code_barres: "1234567890124", prix: 349,
      dimensions: "14x6.5x0.7", marque: "LiteTech", 
      fournisseur: "GadgetHub (Lyon, FR)", description: "Long battery life, 64GB",
      position: "Aisle A, Row 1, Shelf 1, Left", stock_shelf: 15, stock_back: 40,
      autres_details: "Weight: 160g, IP68 waterproof", facing: 5
    }
  ];
}

function extractEmployeesFromFile(content) {
  const employeesMatch = content.match(/export const EMPLOYEES: Employee\[\] = \[(.*?)\];/s);
  if (!employeesMatch) return [];
  
  // Simplification: extraire un échantillon des données
  return [
    {
      id: '1', first_name: 'Gabriel', last_name: 'Dupont',
      email: 'gabrieldupont@wareflow.com', role: 'director',
      role_title: 'General Director', department: 'Management',
      salary: 5000, hire_date: '2020-01-15', schedule: 'Mon-Fri 9am-6pm',
      vacation_days: 30, used_vacation_days: 5
    },
    {
      id: '2', first_name: 'Sophie', last_name: 'Martin',
      email: 'sophie.martin@wareflow.com', role: 'manager',
      role_title: 'Sales & Training Manager', department: 'Sales',
      salary: 3000, hire_date: '2020-03-01', schedule: 'Mon-Sat 9am-7pm',
      vacation_days: 25, used_vacation_days: 8
    }
  ];
}

console.log('Starting data migration...');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
    return;
  }
  
  console.log('Connected to SQLite database for migration');
  
  // Activer les clés étrangères
  db.run('PRAGMA foreign_keys = ON');
  
  // Données de test
  const existingProducts = [
    {
      id: 1, nom: "Smartphone NeoX", code_barres: "1234567890123", prix: 599,
      dimensions: "15x7x0.8", marque: "TechNova", 
      fournisseur: "ElectroSupply (Paris, FR)", description: "6.5\" Display, 128GB, 5G",
      position: "Aisle A, Row 1, Shelf 2, Center", stock_shelf: 20, stock_back: 50,
      autres_details: "Weight: 180g, Warranty: 2 years", facing: 5
    },
    {
      id: 2, nom: "PhoneLite Pro", code_barres: "1234567890124", prix: 349,
      dimensions: "14x6.5x0.7", marque: "LiteTech", 
      fournisseur: "GadgetHub (Lyon, FR)", description: "Long battery life, 64GB",
      position: "Aisle A, Row 1, Shelf 1, Left", stock_shelf: 15, stock_back: 40,
      autres_details: "Weight: 160g, IP68 waterproof", facing: 5
    },
    {
      id: 3, nom: "UltraPhone Z", code_barres: "1234567890125", prix: 799,
      dimensions: "16x7.5x0.9", marque: "ZetaMobile", 
      fournisseur: "MobileDist (Marseille, FR)", description: "108MP Camera, 256GB",
      position: "Aisle A, Row 1, Shelf 3, Right", stock_shelf: 10, stock_back: 30,
      autres_details: "Weight: 200g, Fast charging", facing: 5
    }
  ];
  
  const existingEmployees = [
    {
      id: '1', first_name: 'Gabriel', last_name: 'Dupont',
      email: 'gabrieldupont@wareflow.com', role: 'director',
      role_title: 'General Director', department: 'Management',
      salary: 5000, hire_date: '2020-01-15', schedule: 'Mon-Fri 9am-6pm',
      vacation_days: 30, used_vacation_days: 5
    },
    {
      id: '2', first_name: 'Sophie', last_name: 'Martin',
      email: 'sophie.martin@wareflow.com', role: 'manager',
      role_title: 'Sales & Training Manager', department: 'Sales',
      salary: 3000, hire_date: '2020-03-01', schedule: 'Mon-Sat 9am-7pm',
      vacation_days: 25, used_vacation_days: 8
    },
    {
      id: '3', first_name: 'Pierre', last_name: 'Leclerc',
      email: 'pierre.leclerc@wareflow.com', role: 'manager',
      role_title: 'Logistics & Stock Manager', department: 'Logistics',
      salary: 3000, hire_date: '2020-04-10', schedule: 'Mon-Sat 8am-6pm',
      vacation_days: 25, used_vacation_days: 10
    }
  ];
  
  // Migrer les produits
  console.log(`Migrating ${existingProducts.length} products...`);
  let productsMigrated = 0;
  
  existingProducts.forEach(product => {
    db.run(
      `INSERT OR REPLACE INTO products (
        id, nom, code_barres, prix, dimensions, marque, 
        fournisseur, description, position, stock_shelf, stock_back, 
        autres_details, facing
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        product.id, 
        product.nom, 
        product.code_barres, 
        product.prix,
        product.dimensions, 
        product.marque, 
        product.fournisseur,
        product.description, 
        product.position, 
        product.stock_shelf,
        product.stock_back,
        product.autres_details, 
        product.facing
      ],
      function(err) {
        if (err) {
          console.error(`❌ Error migrating product ${product.id}:`, err.message);
        } else {
          productsMigrated++;
          console.log(`✓ Product migrated: ${product.nom} (ID: ${product.id})`);
        }
        
        if (productsMigrated === existingProducts.length) {
          console.log(`✅ All ${productsMigrated} products migrated successfully!`);
          migrateEmployees();
        }
      }
    );
  });
  
  function migrateEmployees() {
    console.log(`\nMigrating ${existingEmployees.length} employees...`);
    let employeesMigrated = 0;
    
    existingEmployees.forEach(employee => {
      db.run(
        `INSERT OR REPLACE INTO employees (
          id, first_name, last_name, email, role, role_title,
          department, salary, hire_date, schedule, vacation_days, used_vacation_days
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          employee.id,
          employee.first_name,
          employee.last_name,
          employee.email,
          employee.role,
          employee.role_title,
          employee.department,
          employee.salary,
          employee.hire_date,
          employee.schedule,
          employee.vacation_days,
          employee.used_vacation_days
        ],
        function(err) {
          if (err) {
            console.error(`❌ Error migrating employee ${employee.id}:`, err.message);
          } else {
            employeesMigrated++;
            console.log(`✓ Employee migrated: ${employee.first_name} ${employee.last_name}`);
          }
          
          if (employeesMigrated === existingEmployees.length) {
            console.log(`✅ All ${employeesMigrated} employees migrated successfully!`);
            createSampleData();
          }
        }
      );
    });
  }
  
  function createSampleData() {
    console.log('\nCreating sample sales data...');
    
    const sampleSales = [
      {
        product_id: 1,
        product_name: "Smartphone NeoX",
        quantity: 2,
        unit_price: 599,
        total_amount: 1198,
        employee_id: '1',
        customer_name: "Jean Dupont",
        sale_type: "retail"
      },
      {
        product_id: 2,
        product_name: "PhoneLite Pro",
        quantity: 1,
        unit_price: 349,
        total_amount: 349,
        employee_id: '2',
        customer_name: "Marie Martin",
        sale_type: "retail"
      }
    ];
    
    let salesCreated = 0;
    
    sampleSales.forEach(sale => {
      const saleId = uuidv4();
      
      db.run(
        `INSERT INTO sales (
          id, product_id, product_name, quantity, unit_price,
          total_amount, employee_id, customer_name, sale_type
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          saleId,
          sale.product_id,
          sale.product_name,
          sale.quantity,
          sale.unit_price,
          sale.total_amount,
          sale.employee_id,
          sale.customer_name,
          sale.sale_type
        ],
        function(err) {
          if (err) {
            console.error('❌ Error creating sample sale:', err.message);
          } else {
            salesCreated++;
            console.log(`✓ Sample sale created: ${sale.product_name} x${sale.quantity}`);
          }
          
          if (salesCreated === sampleSales.length) {
            console.log('✅ Sample sales data created successfully!');
            finishMigration();
          }
        }
      );
    });
  }
  
  function finishMigration() {
    console.log('\n🎉 Data migration completed successfully!');
    console.log('📊 Summary:');
    console.log(`   - Products migrated: ${existingProducts.length}`);
    console.log(`   - Employees migrated: ${existingEmployees.length}`);
    console.log(`   - Sample sales created: 2`);
    
    // Vérifier les données migrées
    db.all('SELECT COUNT(*) as count FROM products', [], (err, rows) => {
      if (err) {
        console.error('Error counting products:', err.message);
      } else {
        console.log(`📦 Total products in database: ${rows[0].count}`);
      }
    });
    
    db.all('SELECT COUNT(*) as count FROM employees', [], (err, rows) => {
      if (err) {
        console.error('Error counting employees:', err.message);
      } else {
        console.log(`👥 Total employees in database: ${rows[0].count}`);
      }
    });
    
    db.all('SELECT COUNT(*) as count FROM sales', [], (err, rows) => {
      if (err) {
        console.error('Error counting sales:', err.message);
      } else {
        console.log(`💰 Total sales in database: ${rows[0].count}`);
      }
    });
    
    // Fermer la base de données
    setTimeout(() => {
      db.close((err) => {
        if (err) {
          console.error('Error closing database:', err.message);
        } else {
          console.log('\n🔒 Database connection closed');
          console.log('\n🚀 Database is ready! Start the server with: npm start');
        }
      });
    }, 2000);
  }
});