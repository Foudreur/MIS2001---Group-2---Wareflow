const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const http = require('http'); // 1. Import nécessaire
const { Server } = require("socket.io"); // 2. Import Socket.io
const axios = require('axios'); // Pour appeler l'API d'envoi d'email

// Sync Manager will be created after socket.io initialization
let broadcastChange;

const app = express();
const PORT = process.env.PORT || 3006;
const dbPath = path.join(__dirname, 'flowforge.db');

// 3. CRITIQUE : Créer le serveur HTTP en passant 'app'
const server = http.createServer(app);

// 4. Initialiser Socket.io avec les règles CORS (autoriser toutes les connexions WiFi)
const io = new Server(server, {
    cors: {
        origin: "*", // Allow all origins for development
        methods: ["GET", "POST"]
    }
});

// Initialize Sync Manager after socket.io
const createSyncManager = () => {
    /**
     * Fonction pour envoyer des alertes email pour stock bas
     * @param {string} productId - ID du produit
     * @param {string} productName - Nom du produit
     * @param {number} currentStock - Stock actuel
     * @param {number} threshold - Seuil d'alerte
     */
    const sendStockAlertEmail = async (productId, productName, currentStock, threshold) => {
        try {
            console.log(`🔔 [Stock Alert] Produit: ${productName}, Stock: ${currentStock}, Seuil: ${threshold}`);
            
            // Déterminer le type d'alerte
            let alertType = 'critical';
            if (currentStock === 0) {
                alertType = 'out_of_stock';
            } else if (currentStock < 5) {
                alertType = 'critical';
            }
            
            // Appeler l'API d'envoi d'email
            const response = await axios.post('http://localhost:3001/api/send-stock-alert', {
                toEmail: 'manager@wareflow.com', // Email du manager par défaut
                productName: productName,
                currentStock: currentStock,
                threshold: threshold,
                alertType: alertType
            });
            
            console.log(`📧 [Email Sent] Alerte envoyée pour ${productName}: ${currentStock} unités`);
            return response.data;
        } catch (error) {
            console.error('❌ [Email Error] Erreur lors de l\'envoi de l\'alerte:', error.message);
            throw error;
        }
    };

    /**
     * Universal function to Save Data AND Notify everyone
     * @param {string} entity - 'product', 'employee', 'sale', 'finance'
     * @param {string} action - 'create', 'update', 'delete'
     * @param {object} data - The data that was changed
     */
    broadcastChange = (entity, action, data) => {
        // 1. Construct a standard event name, e.g., 'product:update'
        const eventName = `${entity}:${action}`;
        
        // 2. Broadcast to all connected clients (Laptops, Phones, Tablets)
        io.emit(eventName, data);
        
    // 3. Trigger secondary calculations (The "Domino Effect")
    if (entity === 'sale' && action === 'create') {
        recalculateFinance(); // Auto-update Accounting
        updateAnalytics('sale'); // Auto-update Analytics
    }
    
    if (entity === 'employee' && action === 'update') {
        recalculatePayroll(); // If salary changes, update Finance
    }
    
    console.log(`[SYNC] Broadcasted ${eventName}`);
};



    // Helper functions for secondary calculations
    const recalculateFinance = async () => {
        try {
            // Recalculate finance summary and broadcast
            console.log('[SYNC] Recalculating finance data...');
            // This would typically fetch fresh data and broadcast
            io.emit('finance:refresh', { timestamp: new Date().toISOString() });
        } catch (error) {
            console.error('[SYNC] Error recalculating finance:', error);
        }
    };

    const updateAnalytics = async (type) => {
        try {
            console.log(`[SYNC] Updating analytics for ${type}...`);
            io.emit('analytics:refresh', { 
                type, 
                timestamp: new Date().toISOString() 
            });
        } catch (error) {
            console.error('[SYNC] Error updating analytics:', error);
        }
    };

    const recalculatePayroll = async () => {
        try {
            console.log('[SYNC] Recalculating payroll...');
            io.emit('payroll:refresh', { timestamp: new Date().toISOString() });
        } catch (error) {
            console.error('[SYNC] Error recalculating payroll:', error);
        }
    };
};

createSyncManager();

// Middleware CORS pour autoriser toutes les connexions WiFi
app.use(cors({
  origin: "*", // Allow all origins for development
  credentials: true
}));
app.use(bodyParser.json());
app.use(express.static('public'));

// Connexion à la base de données
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
    
    // Activer les clés étrangères
    db.run('PRAGMA foreign_keys = ON');
    
    // Créer la table de logs de débogage
    db.run(`
      CREATE TABLE IF NOT EXISTS debug_logs (
        id TEXT PRIMARY KEY,
        message TEXT NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Créer les triggers pour les timestamps
    db.run(`
      CREATE TRIGGER IF NOT EXISTS update_products_timestamp 
      AFTER UPDATE ON products
      BEGIN
        UPDATE products SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
      END;
    `);
    
    db.run(`
      CREATE TRIGGER IF NOT EXISTS update_employees_timestamp 
      AFTER UPDATE ON employees
      BEGIN
        UPDATE employees SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
      END;
    `);
    
    db.run(`
      CREATE TRIGGER IF NOT EXISTS update_supplier_orders_timestamp 
      AFTER UPDATE ON supplier_orders
      BEGIN
        UPDATE supplier_orders SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
      END;
    `);
    
    // Trigger pour les mouvements de stock automatiques
    db.run(`
      CREATE TRIGGER IF NOT EXISTS stock_movement_after_sale
      AFTER INSERT ON sales
      BEGIN
        INSERT INTO stock_movements (
          id, product_id, movement_type, quantity, 
          previous_quantity, new_quantity, reason, employee_id
        )
        SELECT 
          uuidv4(), NEW.product_id, 'out', NEW.quantity,
          (SELECT stock_shelf FROM products WHERE id = NEW.product_id),
          (SELECT stock_shelf FROM products WHERE id = NEW.product_id) - NEW.quantity,
          'Sale #' || NEW.id, NEW.employee_id
        FROM products WHERE id = NEW.product_id;
        
        UPDATE products 
        SET stock_shelf = stock_shelf - NEW.quantity
        WHERE id = NEW.product_id;
      END;
    `);
    
    // Trigger pour les alertes de stock bas avec envoi d'email
    db.run(`
      CREATE TRIGGER IF NOT EXISTS check_stock_after_update
      AFTER UPDATE ON products
      WHEN NEW.stock_shelf < 10 AND OLD.stock_shelf >= 10
      BEGIN
        -- Log pour le débogage
        INSERT INTO debug_logs (id, message, timestamp) 
        VALUES (uuidv4(), 'Trigger: Stock bas détecté pour ' || NEW.nom || ' (' || NEW.stock_shelf || ' unités)', CURRENT_TIMESTAMP);
        
        -- Insérer l'alerte dans la base de données
        INSERT INTO stock_alerts (
          id, product_id, product_name, alert_type, 
          threshold, current_quantity, priority
        )
        VALUES (
          uuidv4(), NEW.id, NEW.nom, 'low_stock', 
          10, NEW.stock_shelf, 
          CASE WHEN NEW.stock_shelf < 5 THEN 'high' ELSE 'medium' END
        );
      END;
    `);
  }
});

// Socket.io pour les mises à jour en temps réel et compteur de connexions actives
io.on('connection', (socket) => {
    console.log(`User Connected: ${socket.id}`);

    // FIX: Envoyer le compte actuel IMMÉDIATEMENT à tout le monde lors d'une connexion
    // Inclure le nouvel utilisateur
    io.emit('activeUsers', io.engine.clientsCount);
    console.log(`Active users count sent: ${io.engine.clientsCount}`);

    socket.on('disconnect', () => {
        console.log("User Disconnected", socket.id);
        // Mettre à jour tout le monde après déconnexion
        io.emit('activeUsers', io.engine.clientsCount);
        console.log(`Active users count updated after disconnect: ${io.engine.clientsCount}`);
    });
});

// Fonction pour diffuser les mises à jour (adaptée pour Socket.io)
function broadcastUpdate(table, operation, data) {
    const update = { table, operation, data, timestamp: new Date().toISOString() };
    io.emit('dataUpdate', update);
}

// Fonction utilitaire pour logger les synchronisations
function logSync(tableName, recordId, operation, clientId = 'server', details = '') {
  const syncLog = {
    id: uuidv4(),
    table_name: tableName,
    record_id: recordId,
    operation: operation,
    client_id: clientId,
    details: details
  };
  
  db.run(
    'INSERT INTO sync_logs (id, table_name, record_id, operation, client_id, details) VALUES (?, ?, ?, ?, ?, ?)',
    [syncLog.id, syncLog.table_name, syncLog.record_id, syncLog.operation, syncLog.client_id, syncLog.details],
    (err) => {
      if (err) {
        console.error('Error logging sync:', err);
      }
    }
  );
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Products API
app.get('/api/products', (req, res) => {
  const { search, lowStock } = req.query;
  
  let query = 'SELECT * FROM products WHERE 1=1';
  const params = [];
  
  if (search) {
    query += ' AND (nom LIKE ? OR code_barres LIKE ? OR marque LIKE ?)';
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }
  
  if (lowStock === 'true') {
    query += ' AND (stock_shelf < 10)';
  }
  
  query += ' ORDER BY nom';
  
  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.get('/api/products/:id', (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT * FROM products WHERE id = ?', [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (!row) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    
    res.json(row);
  });
});

app.post('/api/products', (req, res) => {
  const product = req.body;
  const productId = uuidv4();
  
  db.run(
    `INSERT INTO products (
      id, nom, code_barres, prix, dimensions, marque, 
      fournisseur, description, position, stock_shelf, stock_back, 
      autres_details, facing
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      productId, product.nom, product.code_barres, product.prix, 
      product.dimensions, product.marque, product.fournisseur,
      product.description, product.position, product.stock_shelf || 0,
      product.stock_back || 0, product.autres_details, product.facing || 5
    ],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      
      logSync('products', productId, 'create', req.headers['client-id']);
      broadcastUpdate('products', 'create', { id: productId, ...product });
      res.json({ id: productId, ...product });
    }
  );
});

app.put('/api/products/:id', (req, res) => {
  const { id } = req.params;
  const product = req.body;
  
  db.run(
    `UPDATE products SET 
      nom = ?, code_barres = ?, prix = ?, dimensions = ?, marque = ?,
      fournisseur = ?, description = ?, position = ?, stock_shelf = ?, 
      stock_back = ?, autres_details = ?, facing = ?
    WHERE id = ?`,
    [
      product.nom, product.code_barres, product.prix, product.dimensions,
      product.marque, product.fournisseur, product.description,
      product.position, product.stock_shelf, product.stock_back,
      product.autres_details, product.facing, id
    ],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      
      if (this.changes === 0) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }
      
      logSync('products', id, 'update', req.headers['client-id']);
      broadcastChange('product', 'update', { id, ...product });
      res.json({ id, ...product });
    }
  );
});

app.delete('/api/products/:id', (req, res) => {
  const { id } = req.params;
  
  db.run('DELETE FROM products WHERE id = ?', [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (this.changes === 0) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    
    logSync('products', id, 'delete', req.headers['client-id']);
    broadcastChange('product', 'delete', { id });
    res.json({ message: 'Product deleted successfully' });
  });
});

// Stock movements API
app.post('/api/products/:id/stock', (req, res) => {
  const { id } = req.params;
  const { movement_type, quantity, reason, employee_id } = req.body;
  
  // Récupérer le stock actuel
  db.get('SELECT stock_shelf, stock_back FROM products WHERE id = ?', [id], (err, product) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    
    const movementId = uuidv4();
    let newShelfStock = product.stock_shelf || 0;
    let newBackStock = product.stock_back || 0;
    
    if (movement_type === 'in') {
      newShelfStock = (product.stock_shelf || 0) + quantity;
    } else if (movement_type === 'out') {
      newShelfStock = Math.max(0, (product.stock_shelf || 0) - quantity);
    } else if (movement_type === 'transfer_to_back') {
      newShelfStock = Math.max(0, (product.stock_shelf || 0) - quantity);
      newBackStock = (product.stock_back || 0) + quantity;
    } else if (movement_type === 'transfer_from_back') {
      newBackStock = Math.max(0, (product.stock_back || 0) - quantity);
      newShelfStock = (product.stock_shelf || 0) + quantity;
    }
    
    // Créer le mouvement de stock
    db.run(
      `INSERT INTO stock_movements (
        id, product_id, movement_type, quantity, 
        previous_quantity, new_quantity, reason, employee_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [movementId, id, movement_type, quantity, product.stock_shelf || 0, newShelfStock, reason, employee_id],
      function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        
        // Mettre à jour le stock du produit
        db.run(
          'UPDATE products SET stock_shelf = ?, stock_back = ? WHERE id = ?',
          [newShelfStock, newBackStock, id],
          function(err) {
            if (err) {
              res.status(500).json({ error: err.message });
              return;
            }
            
            logSync('stock_movements', movementId, 'create', req.headers['client-id']);
            broadcastUpdate('stock_movements', 'create', {
              id: movementId, product_id: id, movement_type, quantity,
              previous_quantity: product.stock_shelf, new_quantity: newQuantity,
              reason, employee_id
            });
            
            res.json({
              id: movementId,
              product_id: id,
              movement_type,
              quantity,
              previous_quantity: product.stock_shelf,
              new_quantity: newQuantity,
              reason,
              employee_id
            });
          }
        );
      }
    );
  });
});

// Sales API
app.post('/api/sales', (req, res) => {
  const sale = req.body;
  const saleId = uuidv4();
  
  console.log(`💰 [Sale] Nouvelle vente: ${sale.product_name} x${sale.quantity} (ID produit: ${sale.product_id})`);
  
  // Vérifier d'abord le stock actuel
  db.get('SELECT stock_shelf, nom FROM products WHERE id = ?', [sale.product_id], (err, product) => {
    if (err) {
      console.error('❌ [Sale Error] Erreur lors de la vérification du stock:', err.message);
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (!product) {
      console.error('❌ [Sale Error] Produit non trouvé avec ID:', sale.product_id);
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    
    const oldStock = product.stock_shelf;
    const newStock = oldStock - sale.quantity;
    
    console.log(`📦 [Stock Update] ${product.nom}: ${oldStock} → ${newStock} unités`);
    
    // Créer la vente
    db.run(
      `INSERT INTO sales (
        id, product_id, product_name, quantity, unit_price,
        total_amount, employee_id, customer_name, sale_type
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        saleId, sale.product_id, sale.product_name, sale.quantity,
        sale.unit_price, sale.total_amount, sale.employee_id,
        sale.customer_name, sale.sale_type || 'retail'
      ],
      function(err) {
        if (err) {
          console.error('❌ [Sale Error] Erreur lors de la création de la vente:', err.message);
          res.status(500).json({ error: err.message });
          return;
        }
        
        // Le trigger SQL mettra automatiquement à jour le stock
        console.log(`✅ [Sale Created] Vente créée avec succès (ID: ${saleId})`);
        
        logSync('sales', saleId, 'create', req.headers['client-id']);
        broadcastUpdate('sales', 'create', { id: saleId, ...sale });
        
        // Vérifier si le stock est bas après la vente
        setTimeout(() => {
          db.get('SELECT stock_shelf, nom FROM products WHERE id = ?', [sale.product_id], (err, updatedProduct) => {
            if (!err && updatedProduct) {
              const currentStock = updatedProduct.stock_shelf;
              const threshold = 10;
              
              console.log(`🔍 [Stock Check] Stock actuel de ${updatedProduct.nom}: ${currentStock} (seuil: ${threshold})`);
              
              if (currentStock < threshold) {
                console.log(`🚨 [Threshold Reached] Stock bas détecté! Envoi d'email...`);
                
                // Envoyer l'alerte email
                sendStockAlertEmail(sale.product_id, updatedProduct.nom, currentStock, threshold)
                  .then(() => {
                    console.log(`📧 [Alert Success] Alerte email envoyée pour ${updatedProduct.nom}`);
                  })
                  .catch(emailError => {
                    console.error("❌ [Alert Error] Erreur lors de l'envoi de l'email:", emailError.message);
                  });
              }
            }
          });
        }, 500); // Attendre un peu pour que le trigger SQL s'exécute
        
        // Créer une écriture comptable automatique
        const accountingEntryId = uuidv4();
        db.run(
          `INSERT INTO accounting_entries (
            id, type, category, amount, description, 
            reference_id, reference_type, employee_id
          ) VALUES (?, 'revenue', 'sales', ?, 'Sale #' || ?, ?, 'sale', ?)`,
          [accountingEntryId, sale.total_amount, saleId, saleId, sale.employee_id],
          function(err) {
            if (err) {
              console.error('Error creating accounting entry:', err);
            }
          }
        );
        
        res.json({ id: saleId, ...sale });
      }
    );
  });
});

// Employees API (similaire aux produits)
app.get('/api/employees', (req, res) => {
  db.all('SELECT * FROM employees ORDER BY first_name, last_name', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Stock alerts API
app.get('/api/stock-alerts', (req, res) => {
  const { acknowledged } = req.query;
  
  let query = 'SELECT * FROM stock_alerts WHERE 1=1';
  const params = [];
  
  if (acknowledged !== undefined) {
    query += ' AND acknowledged = ?';
    params.push(acknowledged === 'true');
  }
  
  query += ' ORDER BY created_at DESC';
  
  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Debug logs API
app.get('/api/debug-logs', (req, res) => {
  const { limit = 50 } = req.query;
  
  db.all('SELECT * FROM debug_logs ORDER BY timestamp DESC LIMIT ?', [limit], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Finance summary API
app.get('/api/finance/summary', (req, res) => {
  // 1. Products data for inventory valuation
  const productsQuery = 'SELECT * FROM products';
  
  // 2. Sales data for revenue calculation
  const salesQuery = 'SELECT * FROM sales';
  
  // 3. Fixed expenses data
  const expensesQuery = "SELECT * FROM accounting_entries WHERE type = 'expense'";
  
  // Execute all queries in parallel
  db.all(productsQuery, [], (err, products) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    db.all(salesQuery, [], (err, sales) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      
      db.all(expensesQuery, [], (err, expenses) => {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        
        // A. Calculate Revenue (Total Sales)
        const revenue = sales.reduce((acc, sale) => acc + (sale.total_amount || 0), 0);
        
        // B. Calculate Inventory Assets (Stock * Cost per item)
        // Assume cost is 60% of price for all products
        const inventoryValue = products.reduce((acc, item) => {
          const cost = (item.prix || 0) * 0.6; // 60% cost margin
          const totalStock = (item.stock_shelf || 0) + (item.stock_back || 0);
          return acc + (cost * totalStock);
        }, 0);
        
        // C. Calculate Operating Costs (Fixed Expenses)
        const operatingCosts = expenses.reduce((acc, expense) => acc + (expense.amount || 0), 0);
        
        // D. Calculate Net Income
        const netIncome = revenue - operatingCosts;
        
        // Send the calculated object to React
        res.json({
          revenue: revenue,
          operatingCosts: operatingCosts,
          netIncome: netIncome,
          transactionsCount: sales.length,
          assets: {
            inventory: inventoryValue,
            cash: Math.round(revenue * 1.5), // Estimated cash based on revenue
            equipment: 150000 // Fixed equipment value
          },
          liabilities: {
            salaries: expenses.reduce((acc, expense) => {
              return expense.category === 'salaries' ? acc + (expense.amount || 0) : acc;
            }, 0),
            debts: 25000 // Fixed debts
          }
        });
      });
    });
  });
});

// Synchronisation des données
app.get('/api/sync', (req, res) => {
  const { since } = req.query;
  const sinceDate = since ? new Date(since) : new Date(0);
  
  const syncData = {};
  
  // Récupérer toutes les tables avec leurs dernières modifications
  const tables = ['products', 'employees', 'sales', 'stock_movements', 'supplier_orders', 'accounting_entries', 'stock_alerts'];
  
  let completed = 0;
  
  tables.forEach(table => {
    let timestampColumn = 'updated_at';
    if (table === 'sales' || table === 'stock_movements' || table === 'accounting_entries') {
      timestampColumn = 'timestamp';
    }
    
    db.all(`SELECT * FROM ${table} WHERE ${timestampColumn} > ?`, [sinceDate.toISOString()], (err, rows) => {
      if (err) {
        console.error(`Error syncing ${table}:`, err);
      } else {
        syncData[table] = rows;
      }
      
      completed++;
      if (completed === tables.length) {
        res.json({
          timestamp: new Date().toISOString(),
          data: syncData
        });
      }
    });
  });
});

// Gestion des erreurs
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// 5. CRITIQUE : Changer app.listen en server.listen
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Data server running on http://0.0.0.0:${PORT}`);
  console.log(`Socket.io server running on http://0.0.0.0:${PORT}`);
  console.log(`Accessible from other devices on: http://YOUR_IP_ADDRESS:${PORT}`);
  console.log('To find your IP address, run: ipconfig | findstr IPv4');
});

// Nettoyer à l'arrêt
process.on('SIGINT', () => {
  console.log('Shutting down server...');
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err.message);
    } else {
      console.log('Database connection closed');
    }
    process.exit(0);
  });
});