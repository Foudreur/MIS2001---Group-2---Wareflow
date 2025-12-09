const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3004;
const dbPath = path.join(__dirname, 'flowforge.db');

app.use(cors());
app.use(express.json());

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
  }
});

// Finance summary API - simplified test version
app.get('/api/finance/summary', (req, res) => {
  console.log('Finance API called');
  
  // Return mock data for testing
  res.json({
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
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Test server running on http://localhost:${PORT}`);
});