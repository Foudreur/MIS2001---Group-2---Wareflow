import { db } from './db';

export async function exportDatabase() {
  const data = {
    version: '1.0',
    exportDate: new Date().toISOString(),
    products: await db.products.toArray(),
    employees: await db.employees.toArray(),
    stockMovements: await db.stockMovements.toArray(),
    sales: await db.sales.toArray(),
    deliveries: await db.deliveries.toArray(),
    salaryChanges: await db.salaryChanges.toArray(),
    vacationRequests: await db.vacationRequests.toArray(),
    supplierOrders: await db.supplierOrders.toArray(),
    accountingEntries: await db.accountingEntries.toArray()
  };

  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `wareflow_backup_${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importDatabase(file: File) {
  const text = await file.text();
  const data = JSON.parse(text);

  await db.transaction('rw', db.tables, async () => {
    await db.products.clear();
    await db.employees.clear();
    await db.stockMovements.clear();
    await db.sales.clear();
    await db.deliveries.clear();
    await db.salaryChanges.clear();
    await db.vacationRequests.clear();
    await db.supplierOrders.clear();
    await db.accountingEntries.clear();

    await db.products.bulkAdd(data.products);
    await db.employees.bulkAdd(data.employees);
    await db.stockMovements.bulkAdd(data.stockMovements);
    await db.sales.bulkAdd(data.sales);
    await db.deliveries.bulkAdd(data.deliveries);
    await db.salaryChanges.bulkAdd(data.salaryChanges);
    await db.vacationRequests.bulkAdd(data.vacationRequests);
    await db.supplierOrders.bulkAdd(data.supplierOrders);
    await db.accountingEntries.bulkAdd(data.accountingEntries);
  });
}
