const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const dbPath = path.join(__dirname, 'flowforge.db');

console.log('Inserting sample data into database...');

// Données des produits (adaptées de votre SQL)
const products = [
  // Smartphones
  { name: 'Smartphone NeoX', barcode: '1234567890123', brand: 'TechNova', price: 599.00, stock: 70 },
  { name: 'PhoneLite Pro', barcode: '1234567890124', brand: 'LiteTech', price: 349.00, stock: 55 },
  { name: 'UltraPhone Z', barcode: '1234567890125', brand: 'ZetaMobile', price: 799.00, stock: 40 },
  { name: 'BudgetPhone S', barcode: '1234567890126', brand: 'SmartBudget', price: 199.00, stock: 85 },
  { name: 'GamingPhone Max', barcode: '1234567890127', brand: 'GameForge', price: 899.00, stock: 33 },
  { name: 'EcoPhone Green', barcode: '1234567890128', brand: 'EcoMobile', price: 449.00, stock: 63 },
  { name: 'FoldPhone Flex', barcode: '1234567890129', brand: 'FlexTech', price: 1299.00, stock: 20 },
  { name: 'SeniorPhone Easy', barcode: '1234567890130', brand: 'EasyTech', price: 149.00, stock: 100 },
  { name: 'ProPhone Elite', barcode: '1234567890131', brand: 'EliteMobile', price: 699.00, stock: 47 },
  { name: 'MiniPhone Compact', barcode: '1234567890132', brand: 'CompactTech', price: 299.00, stock: 77 },
  
  // Tablettes
  { name: 'TabPro 10"', barcode: '1234567890133', brand: 'TabNova', price: 399.00, stock: 55 },
  { name: 'LiteTab 8"', barcode: '1234567890134', brand: 'LiteTech', price: 249.00, stock: 70 },
  { name: 'UltraTab 12"', barcode: '1234567890135', brand: 'ZetaMobile', price: 599.00, stock: 40 },
  { name: 'BudgetTab 7"', barcode: '1234567890136', brand: 'SmartBudget', price: 149.00, stock: 85 },
  { name: 'GameTab Max', barcode: '1234567890137', brand: 'GameForge', price: 499.00, stock: 47 },
  { name: 'EcoTab Green', barcode: '1234567890138', brand: 'EcoMobile', price: 349.00, stock: 63 },
  { name: 'FoldTab Flex', barcode: '1234567890139', brand: 'FlexTech', price: 799.00, stock: 28 },
  { name: 'KidsTab Easy', barcode: '1234567890140', brand: 'EasyTech', price: 199.00, stock: 77 },
  { name: 'ProTab Elite', barcode: '1234567890141', brand: 'EliteMobile', price: 549.00, stock: 54 },
  { name: 'MiniTab Compact', barcode: '1234567890142', brand: 'CompactTech', price: 299.00, stock: 70 },
  
  // Ordinateurs
  { name: 'Laptop NeoX', barcode: '1234567890143', brand: 'TechNova', price: 999.00, stock: 40 },
  { name: 'Netbook Lite', barcode: '1234567890144', brand: 'LiteTech', price: 499.00, stock: 55 },
  { name: 'UltraBook Z', barcode: '1234567890145', brand: 'ZetaMobile', price: 1299.00, stock: 33 },
  { name: 'Budget PC S', barcode: '1234567890146', brand: 'SmartBudget', price: 399.00, stock: 70 },
  { name: 'Gaming PC Max', barcode: '1234567890147', brand: 'GameForge', price: 1499.00, stock: 26 },
  { name: 'EcoLaptop Green', barcode: '1234567890148', brand: 'EcoMobile', price: 799.00, stock: 47 },
  { name: '2-in-1 Flex', barcode: '1234567890149', brand: 'FlexTech', price: 899.00, stock: 40 },
  { name: 'Office PC Easy', barcode: '1234567890150', brand: 'EasyTech', price: 599.00, stock: 63 },
  { name: 'Pro Workstation', barcode: '1234567890151', brand: 'EliteMobile', price: 1999.00, stock: 20 },
  { name: 'Mini PC Compact', barcode: '1234567890152', brand: 'CompactTech', price: 349.00, stock: 85 },
  
  // Électroménager
  { name: 'Fridge NeoX', barcode: '1234567890153', brand: 'TechNova', price: 699.00, stock: 25 },
  { name: 'Washing Machine Lite', barcode: '1234567890154', brand: 'LiteTech', price: 449.00, stock: 33 },
  { name: 'Oven Ultra Z', barcode: '1234567890155', brand: 'ZetaMobile', price: 599.00, stock: 24 },
  { name: 'Vacuum Cleaner Budget', barcode: '1234567890156', brand: 'SmartBudget', price: 199.00, stock: 55 },
  { name: 'Microwave Max', barcode: '1234567890157', brand: 'GameForge', price: 149.00, stock: 70 },
  { name: 'Coffee Maker Green', barcode: '1234567890158', brand: 'EcoMobile', price: 99.00, stock: 85 },
  { name: 'Blender Flex', barcode: '1234567890159', brand: 'FlexTech', price: 79.00, stock: 63 },
  { name: 'Iron Easy', barcode: '1234567890160', brand: 'EasyTech', price: 49.00, stock: 100 },
  { name: 'Hair Dryer Pro', barcode: '1234567890161', brand: 'EliteMobile', price: 59.00, stock: 77 },
  { name: 'Kitchen Robot Compact', barcode: '1234567890162', brand: 'CompactTech', price: 299.00, stock: 40 },
  
  // Accessoires
  { name: 'Audio Headphones Pro', barcode: '1234567890163', brand: 'TechNova', price: 149.00, stock: 100 },
  { name: 'Gaming Mouse RGB', barcode: '1234567890164', brand: 'GameForge', price: 49.00, stock: 145 },
  { name: 'Mechanical Keyboard', barcode: '1234567890165', brand: 'EliteMobile', price: 99.00, stock: 85 },
  { name: 'HD Webcam', barcode: '1234567890166', brand: 'LiteTech', price: 69.00, stock: 115 },
  { name: 'USB-C Hub', barcode: '1234567890167', brand: 'CompactTech', price: 39.00, stock: 170 },
  { name: 'LED Desk Lamp', barcode: '1234567890168', brand: 'EcoMobile', price: 29.00, stock: 130 },
  { name: 'Wireless Charger', barcode: '1234567890169', brand: 'ZetaMobile', price: 25.00, stock: 185 },
  { name: 'External Battery', barcode: '1234567890170', brand: 'TechNova', price: 35.00, stock: 200 },
  { name: 'Phone Stand', barcode: '1234567890171', brand: 'SmartBudget', price: 15.00, stock: 220 },
  { name: '4K HDMI Cable', barcode: '1234567890172', brand: 'FlexTech', price: 19.00, stock: 260 },
  { name: 'Travel Adapter', barcode: '1234567890173', brand: 'EasyTech', price: 22.00, stock: 145 },
  { name: 'Bluetooth Speaker', barcode: '1234567890174', brand: 'GameForge', price: 79.00, stock: 100 },
  { name: 'XXL Mouse Pad', barcode: '1234567890175', brand: 'EliteMobile', price: 29.00, stock: 130 },
  { name: 'Smart Watch', barcode: '1234567890176', brand: 'TechNova', price: 199.00, stock: 85 },
  { name: 'VR Headset', barcode: '1234567890177', brand: 'GameForge', price: 399.00, stock: 33 }
];

// Données des employés
const employees = [
  { id: uuidv4(), first_name: 'Alice', last_name: 'Martin', email: 'alice.martin@flowforge.com', role: 'manager', department: 'Management' },
  { id: uuidv4(), first_name: 'Bob', last_name: 'Dubois', email: 'bob.dubois@flowforge.com', role: 'cashier', department: 'Sales' },
  { id: uuidv4(), first_name: 'Claire', last_name: 'Moreau', email: 'claire.moreau@flowforge.com', role: 'stock_manager', department: 'Inventory' },
  { id: uuidv4(), first_name: 'David', last_name: 'Lefebvre', email: 'david.lefebvre@flowforge.com', role: 'accountant', department: 'Finance' }
];

// Connexion à la base de données
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
    return;
  }
  
  console.log('Connected to SQLite database');
  
  // Vider les tables existantes
  db.serialize(() => {
    // Supprimer les données existantes
    db.run('DELETE FROM products', (err) => {
      if (err) {
        console.error('Error clearing products:', err.message);
      } else {
        console.log('Products table cleared');
      }
    });
    
    db.run('DELETE FROM employees', (err) => {
      if (err) {
        console.error('Error clearing employees:', err.message);
      } else {
        console.log('Employees table cleared');
      }
    });
    
    // Insérer les employés
    employees.forEach(employee => {
      db.run(
        `INSERT INTO employees (id, first_name, last_name, email, role, department, salary, hire_date) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [employee.id, employee.first_name, employee.last_name, employee.email, 
         employee.role, employee.department, 3000, '2024-01-15'],
        (err) => {
          if (err) {
            console.error('Error inserting employee:', err.message);
          }
        }
      );
    });
    console.log(`Inserted ${employees.length} employees`);
    
    // Insérer les produits avec stock back (inventaire en réserve)
    products.forEach(product => {
      // Générer des valeurs réalistes pour le stock back (généralement 20-50% du stock shelf)
      const backStock = Math.floor(product.stock * (0.2 + Math.random() * 0.3)); // 20-50% du stock shelf
      
      db.run(
        `INSERT INTO products (nom, code_barres, prix, marque, fournisseur, stock_shelf, stock_back, description) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          product.name, 
          product.barcode, 
          product.price, 
          product.brand,
          product.brand + ' Inc.', // Le fournisseur est la marque
          product.stock,
          backStock,
          `${product.brand} ${product.name} - High quality product`
        ],
        (err) => {
          if (err) {
            console.error('Error inserting product:', err.message);
          }
        }
      );
    });
    console.log(`Inserted ${products.length} products`);
    
    // Créer quelques ventes de démonstration
    setTimeout(() => {
      // Récupérer les IDs des produits et employés
      db.all('SELECT id FROM products LIMIT 5', (err, productRows) => {
        if (err) {
          console.error('Error fetching products:', err.message);
          return;
        }
        
        db.all('SELECT id FROM employees WHERE role = ?', ['cashier'], (err, employeeRows) => {
          if (err) {
            console.error('Error fetching employees:', err.message);
            return;
          }
          
          // Créer des ventes de démonstration
          const sales = [
            { product_id: productRows[0].id, quantity: 2, unit_price: 599.00, customer_name: 'Jean Dupont' },
            { product_id: productRows[1].id, quantity: 1, unit_price: 349.00, customer_name: 'Marie Curie' },
            { product_id: productRows[2].id, quantity: 1, unit_price: 799.00, customer_name: 'Pierre Durand' },
            { product_id: productRows[3].id, quantity: 3, unit_price: 199.00, customer_name: 'Sophie Lambert' },
            { product_id: productRows[4].id, quantity: 1, unit_price: 899.00, customer_name: 'Thomas Morel' }
          ];
          
          sales.forEach(sale => {
            const saleId = uuidv4();
            const employeeId = employeeRows[0].id;
            const totalAmount = sale.quantity * sale.unit_price;
            
            // Récupérer le nom du produit
            db.get('SELECT nom FROM products WHERE id = ?', [sale.product_id], (err, product) => {
              if (err) {
                console.error('Error fetching product name:', err.message);
                return;
              }
              
              db.run(
                `INSERT INTO sales (id, product_id, product_name, quantity, unit_price, total_amount, employee_id, customer_name) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [saleId, sale.product_id, product.nom, sale.quantity, 
                 sale.unit_price, totalAmount, employeeId, sale.customer_name],
                (err) => {
                  if (err) {
                    console.error('Error inserting sale:', err.message);
                  }
                }
              );
            });
          });
          console.log('Inserted 5 sample sales');
        });
      });
    }, 1000);
    
    // Créer quelques alertes de stock (pour les produits avec stock < 10)
    setTimeout(() => {
      db.all('SELECT id, nom, stock_shelf FROM products WHERE stock_shelf < 10', (err, lowStockProducts) => {
        if (err) {
          console.error('Error fetching low stock products:', err.message);
          return;
        }
        
        lowStockProducts.forEach(product => {
          const alertId = uuidv4();
          db.run(
            `INSERT INTO stock_alerts (id, product_id, product_name, alert_type, threshold, current_quantity, priority) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [alertId, product.id, product.nom, 'low_stock', 10, product.stock_shelf, 
             product.stock_shelf < 5 ? 'high' : 'medium'],
            (err) => {
              if (err) {
                console.error('Error inserting stock alert:', err.message);
              }
            }
          );
        });
        console.log(`Created ${lowStockProducts.length} stock alerts for low inventory products`);
      });
    }, 2000);
  });
  
  // Fermer la base de données après l'insertion
  setTimeout(() => {
    db.close((err) => {
      if (err) {
        console.error('Error closing database:', err.message);
      } else {
        console.log('Database connection closed');
        console.log('✅ Sample data insertion completed successfully!');
        console.log(`📦 Inserted: ${products.length} products, ${employees.length} employees, 5 sample sales`);
      }
    });
  }, 3000);
});