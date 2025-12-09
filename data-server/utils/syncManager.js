const { io } = require('../server'); // Import your socket instance

/**
 * Universal function to Save Data AND Notify everyone
 * @param {string} entity - 'product', 'employee', 'sale', 'finance'
 * @param {string} action - 'create', 'update', 'delete'
 * @param {object} data - The data that was changed
 */
const broadcastChange = (entity, action, data) => {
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

module.exports = { broadcastChange };