import React from 'react';
import { useGlobalState } from '@/contexts/GlobalState';

const GlobalStateExample = () => {
  const { inventory, employees, finance, refreshInventory, refreshFinance } = useGlobalState();

  return (
    <div className="p-6 space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-2xl font-bold mb-4">ERP System - Single Source of Truth</h2>
        <p className="text-gray-600 mb-6">
          This component demonstrates the centralized ERP system with real-time synchronization.
          All data is managed through the GlobalState context and updates automatically across all connected devices.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Inventory Status */}
          <div className="bg-blue-50 rounded-lg p-4">
            <h3 className="font-semibold text-blue-800 mb-2">📦 Inventory</h3>
            <p className="text-3xl font-bold text-blue-600">{inventory.length}</p>
            <p className="text-sm text-blue-700">Products in stock</p>
            <button 
              onClick={refreshInventory}
              className="mt-2 px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
            >
              Refresh
            </button>
          </div>

          {/* Employees Status */}
          <div className="bg-green-50 rounded-lg p-4">
            <h3 className="font-semibold text-green-800 mb-2">👥 Employees</h3>
            <p className="text-3xl font-bold text-green-600">{employees.length}</p>
            <p className="text-sm text-green-700">Active employees</p>
          </div>

          {/* Finance Status */}
          <div className="bg-purple-50 rounded-lg p-4">
            <h3 className="font-semibold text-purple-800 mb-2">💰 Finance</h3>
            <p className="text-2xl font-bold text-purple-600">€{finance.revenue.toLocaleString()}</p>
            <p className="text-sm text-purple-700">Total revenue</p>
            <button 
              onClick={refreshFinance}
              className="mt-2 px-3 py-1 bg-purple-600 text-white text-sm rounded hover:bg-purple-700"
            >
              Refresh
            </button>
          </div>
        </div>

        {/* Real-time Updates Section */}
        <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <h3 className="font-semibold text-yellow-800 mb-2">⚡ Real-time Synchronization</h3>
          <p className="text-sm text-yellow-700">
            When you modify data in any module (HR, Inventory, Finance), all connected devices 
            will receive instant updates through the centralized event architecture.
          </p>
          <ul className="text-sm text-yellow-700 mt-2 space-y-1">
            <li>• Update product stock → Inventory & Finance pages update instantly</li>
            <li>• Modify employee salary → HR & Finance pages update instantly</li>
            <li>• Record a sale → Inventory, Finance, & Analytics pages update instantly</li>
          </ul>
        </div>
      </div>

      {/* How it works */}
      <div className="bg-gray-50 rounded-lg p-6">
        <h3 className="text-lg font-semibold mb-4">🏗️ Architecture Overview</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="bg-white p-4 rounded border">
            <h4 className="font-semibold mb-2">1. Database Foundation</h4>
            <p className="text-gray-600">Relational database with foreign keys ensuring data integrity across all modules.</p>
          </div>
          <div className="bg-white p-4 rounded border">
            <h4 className="font-semibold mb-2">2. Universal Sync Manager</h4>
            <p className="text-gray-600">Centralized backend helper that broadcasts changes whenever data is saved.</p>
          </div>
          <div className="bg-white p-4 rounded border">
            <h4 className="font-semibold mb-2">3. Global State Context</h4>
            <p className="text-gray-600">Frontend "global brain" that listens to events and updates all components in real-time.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GlobalStateExample;