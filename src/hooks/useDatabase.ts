import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db';

export function useProducts() {
  return useLiveQuery(() => db.products.toArray(), []);
}

export function useProduct(id: number) {
  return useLiveQuery(() => db.products.get(id), [id]);
}

export function useEmployees() {
  return useLiveQuery(() => db.employees.toArray(), []);
}

export function useSales(startDate?: Date, endDate?: Date) {
  return useLiveQuery(async () => {
    let query = db.sales.orderBy('timestamp').reverse();
    if (startDate) {
      query = query.filter(s => s.timestamp >= startDate);
    }
    if (endDate) {
      query = query.filter(s => s.timestamp <= endDate);
    }
    return query.toArray();
  }, [startDate, endDate]);
}

export function useStockMovements(productId?: number) {
  return useLiveQuery(() => {
    if (productId) {
      return db.stockMovements.where('productId').equals(productId).reverse().toArray();
    }
    return db.stockMovements.orderBy('timestamp').reverse().limit(100).toArray();
  }, [productId]);
}

export function useDeliveries(status?: string) {
  return useLiveQuery(() => {
    if (status) {
      return db.deliveries.where('status').equals(status).toArray();
    }
    return db.deliveries.toArray();
  }, [status]);
}

export function useLowStockProducts() {
  return useLiveQuery(async () => {
    const products = await db.products.toArray();
    return products.filter(p => p.stock.shelf < 5);
  }, []);
}

export function useAccountingEntries(type?: string) {
  return useLiveQuery(() => {
    if (type) {
      return db.accountingEntries.where('type').equals(type).toArray();
    }
    return db.accountingEntries.orderBy('timestamp').reverse().toArray();
  }, [type]);
}

export function useVacationRequests(status?: string) {
  return useLiveQuery(() => {
    if (status) {
      return db.vacationRequests.where('status').equals(status).toArray();
    }
    return db.vacationRequests.toArray();
  }, [status]);
}

export function useSupplierOrders(status?: string) {
  return useLiveQuery(() => {
    if (status) {
      return db.supplierOrders.where('status').equals(status).toArray();
    }
    return db.supplierOrders.toArray();
  }, [status]);
}

export function useScanHistory(productId?: number, days?: number) {
  return useLiveQuery(() => {
    let query = db.scanHistory.orderBy('timestamp').reverse();
    
    if (productId) {
      query = query.filter(s => s.productId === productId);
    }
    
    if (days) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      query = query.filter(s => s.timestamp >= cutoffDate);
    }
    
    return query.toArray();
  }, [productId, days]);
}

export function useStockAlerts(acknowledged?: boolean) {
  return useLiveQuery(() => {
    if (acknowledged !== undefined) {
      return db.stockAlerts.filter(a => a.acknowledged === acknowledged).toArray();
    }
    return db.stockAlerts.orderBy('timestamp').reverse().toArray();
  }, [acknowledged]);
}
