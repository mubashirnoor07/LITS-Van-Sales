/**
 * VAN Sales Backoffice - Mock database with full data flow.
 * All mutations update in-memory state; optional localStorage persist.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'van_sales_mock_db';

  const db = {
    users: [
      { id: '1', username: 'admin', password: 'admin', name: 'Admin User', role: 'admin' },
      { id: '2', username: 'manager', password: 'manager', name: 'Sales Manager', role: 'manager' },
      { id: '3', username: 'viewer', password: 'viewer', name: 'Viewer', role: 'viewer' }
    ],
    salespersons: [
      { code: 'SP01', name: 'Ahmed Ali' },
      { code: 'SP02', name: 'Sara Khan' },
      { code: 'SP03', name: 'Omar Hassan' }
    ],
    locations: [
      { code: 'WH1', name: 'Warehouse North' },
      { code: 'WH2', name: 'Warehouse South' },
      { code: 'VAN1', name: 'Van Stock 1' }
    ],
    customers: [
      { id: '1', no: 'C001', name: 'Al Noor Trading', name2: '', phoneNo: '+966501234567', postCode: '12345', locationCode: 'WH1', salespersonCode: 'SP01', balanceLcy: 12500, creditLimitLcy: 50000, blocked: '', lastDateModified: '2025-02-01', lat: 24.7136, lng: 46.6753 },
      { id: '2', no: 'C002', name: 'Gulf Retail Co', name2: '', phoneNo: '+966509876543', postCode: '23456', locationCode: 'WH1', salespersonCode: 'SP02', balanceLcy: 8300, creditLimitLcy: 30000, blocked: '', lastDateModified: '2025-02-02', lat: 24.7236, lng: 46.6853 },
      { id: '3', no: 'C003', name: 'City Mart', name2: '', phoneNo: '+966551112233', postCode: '34567', locationCode: 'WH2', salespersonCode: 'SP01', balanceLcy: 0, creditLimitLcy: 20000, blocked: '', lastDateModified: '2025-02-03', lat: 24.7336, lng: 46.6953 },
      { id: '4', no: 'C004', name: 'Desert Wholesale', name2: '', phoneNo: '+966552223344', postCode: '45678', locationCode: 'WH2', salespersonCode: 'SP02', balanceLcy: 4200, creditLimitLcy: 25000, blocked: '', lastDateModified: '2025-01-20', lat: 24.7436, lng: 46.7053 },
      { id: '5', no: 'C005', name: 'Riyadh Foods', name2: '', phoneNo: '+966553334455', postCode: '56789', locationCode: 'WH1', salespersonCode: 'SP01', balanceLcy: 0, creditLimitLcy: 40000, blocked: '', lastDateModified: '2025-01-25', lat: 24.7536, lng: 46.7153 },
      { id: '6', no: 'C006', name: 'Eastern Traders', name2: '', phoneNo: '+966554445566', postCode: '67890', locationCode: 'WH1', salespersonCode: 'SP03', balanceLcy: 15000, creditLimitLcy: 60000, blocked: '', lastDateModified: '2025-02-01', lat: 24.7636, lng: 46.7253 }
    ],
    invoices: [
      { id: '1', no: 'INV-2025-001', orderNo: 'SO-1001', sellToCustomerNo: 'C001', sellToCustomerName: 'Al Noor Trading', amount: 4500, amountIncludingVat: 5175, remainingAmount: 1500, postingDate: '2025-02-01', salespersonCode: 'SP01', dueDate: '2025-02-15', currencyCode: 'SAR' },
      { id: '2', no: 'INV-2025-002', orderNo: 'SO-1002', sellToCustomerNo: 'C002', sellToCustomerName: 'Gulf Retail Co', amount: 3200, amountIncludingVat: 3680, remainingAmount: 3200, postingDate: '2025-02-02', salespersonCode: 'SP02', dueDate: '2025-02-16', currencyCode: 'SAR' },
      { id: '3', no: 'INV-2025-003', orderNo: 'SO-1003', sellToCustomerNo: 'C001', sellToCustomerName: 'Al Noor Trading', amount: 2100, amountIncludingVat: 2415, remainingAmount: 0, postingDate: '2025-02-03', salespersonCode: 'SP01', dueDate: '2025-02-17', currencyCode: 'SAR' },
      { id: '4', no: 'INV-2025-004', orderNo: 'SO-1004', sellToCustomerNo: 'C004', sellToCustomerName: 'Desert Wholesale', amount: 5800, amountIncludingVat: 6670, remainingAmount: 2470, postingDate: '2025-02-04', salespersonCode: 'SP02', dueDate: '2025-02-18', currencyCode: 'SAR' },
      { id: '5', no: 'INV-2025-005', orderNo: 'SO-1005', sellToCustomerNo: 'C003', sellToCustomerName: 'City Mart', amount: 1900, amountIncludingVat: 2185, remainingAmount: 2185, postingDate: '2025-02-05', salespersonCode: 'SP01', dueDate: '2025-02-19', currencyCode: 'SAR' },
      { id: '6', no: 'INV-2025-006', orderNo: 'SO-1006', sellToCustomerNo: 'C005', sellToCustomerName: 'Riyadh Foods', amount: 7200, amountIncludingVat: 8280, remainingAmount: 0, postingDate: '2025-02-06', salespersonCode: 'SP01', dueDate: '2025-02-20', currencyCode: 'SAR' },
      { id: '7', no: 'INV-2024-101', orderNo: 'SO-901', sellToCustomerNo: 'C001', sellToCustomerName: 'Al Noor Trading', amount: 5200, amountIncludingVat: 5980, remainingAmount: 0, postingDate: '2025-01-10', salespersonCode: 'SP01', dueDate: '2025-01-24', currencyCode: 'SAR' },
      { id: '8', no: 'INV-2024-102', orderNo: 'SO-902', sellToCustomerNo: 'C002', sellToCustomerName: 'Gulf Retail Co', amount: 2800, amountIncludingVat: 3220, remainingAmount: 0, postingDate: '2025-01-12', salespersonCode: 'SP02', dueDate: '2025-01-26', currencyCode: 'SAR' },
      { id: '9', no: 'INV-2024-103', orderNo: 'SO-903', sellToCustomerNo: 'C004', sellToCustomerName: 'Desert Wholesale', amount: 4100, amountIncludingVat: 4715, remainingAmount: 0, postingDate: '2025-01-15', salespersonCode: 'SP02', dueDate: '2025-01-29', currencyCode: 'SAR' },
      { id: '10', no: 'INV-2024-104', orderNo: 'SO-904', sellToCustomerNo: 'C003', sellToCustomerName: 'City Mart', amount: 3500, amountIncludingVat: 4025, remainingAmount: 0, postingDate: '2025-01-18', salespersonCode: 'SP01', dueDate: '2025-02-01', currencyCode: 'SAR' },
      { id: '11', no: 'INV-2024-105', orderNo: 'SO-905', sellToCustomerNo: 'C005', sellToCustomerName: 'Riyadh Foods', amount: 6100, amountIncludingVat: 7015, remainingAmount: 0, postingDate: '2025-01-22', salespersonCode: 'SP01', dueDate: '2025-02-05', currencyCode: 'SAR' },
      { id: '12', no: 'INV-2024-106', orderNo: 'SO-906', sellToCustomerNo: 'C001', sellToCustomerName: 'Al Noor Trading', amount: 2400, amountIncludingVat: 2760, remainingAmount: 0, postingDate: '2025-01-25', salespersonCode: 'SP01', dueDate: '2025-02-08', currencyCode: 'SAR' },
      { id: '13', no: 'INV-2024-107', orderNo: 'SO-907', sellToCustomerNo: 'C006', sellToCustomerName: 'Eastern Traders', amount: 8900, amountIncludingVat: 10235, remainingAmount: 5235, postingDate: '2025-01-28', salespersonCode: 'SP03', dueDate: '2025-02-11', currencyCode: 'SAR' },
      { id: '14', no: 'INV-2024-108', orderNo: 'SO-908', sellToCustomerNo: 'C002', sellToCustomerName: 'Gulf Retail Co', amount: 1650, amountIncludingVat: 1898, remainingAmount: 1898, postingDate: '2025-01-30', salespersonCode: 'SP02', dueDate: '2025-02-13', currencyCode: 'SAR' },
      // Seed data for 2026-02 to test commission calculation
      { id: '15', no: 'INV-2026-001', orderNo: 'SO-2001', sellToCustomerNo: 'C001', sellToCustomerName: 'Al Noor Trading', amount: 8000, amountIncludingVat: 9200, remainingAmount: 0, postingDate: '2026-02-03', salespersonCode: 'SP01', dueDate: '2026-02-17', currencyCode: 'SAR' },
      { id: '16', no: 'INV-2026-002', orderNo: 'SO-2002', sellToCustomerNo: 'C002', sellToCustomerName: 'Gulf Retail Co', amount: 5200, amountIncludingVat: 5980, remainingAmount: 1200, postingDate: '2026-02-05', salespersonCode: 'SP02', dueDate: '2026-02-19', currencyCode: 'SAR' },
      { id: '17', no: 'INV-2026-003', orderNo: 'SO-2003', sellToCustomerNo: 'C006', sellToCustomerName: 'Eastern Traders', amount: 10400, amountIncludingVat: 11960, remainingAmount: 0, postingDate: '2026-02-10', salespersonCode: 'SP03', dueDate: '2026-02-24', currencyCode: 'SAR' }
    ],
    payments: [
      { id: '1', externalDocumentNo: 'INV-2025-001', paymentReference: 'PAY-001', paymentAmount: 3000, customerNo: 'C001', customerName: 'Al Noor Trading', paymentDate: '2025-02-05', paymentType: 'Cash' },
      { id: '2', externalDocumentNo: 'INV-2025-003', paymentReference: 'PAY-002', paymentAmount: 2100, customerNo: 'C001', customerName: 'Al Noor Trading', paymentDate: '2025-02-06', paymentType: 'Bank Transfer' },
      { id: '3', externalDocumentNo: 'INV-2025-004', paymentReference: 'PAY-003', paymentAmount: 4200, customerNo: 'C004', customerName: 'Desert Wholesale', paymentDate: '2025-02-06', paymentType: 'Cash' },
      { id: '4', externalDocumentNo: 'INV-2025-006', paymentReference: 'PAY-004', paymentAmount: 8280, customerNo: 'C005', customerName: 'Riyadh Foods', paymentDate: '2025-02-07', paymentType: 'Bank Transfer' },
      { id: '5', externalDocumentNo: 'INV-2024-101', paymentReference: 'PAY-101', paymentAmount: 5980, customerNo: 'C001', customerName: 'Al Noor Trading', paymentDate: '2025-01-20', paymentType: 'Cash' },
      { id: '6', externalDocumentNo: 'INV-2024-102', paymentReference: 'PAY-102', paymentAmount: 3220, customerNo: 'C002', customerName: 'Gulf Retail Co', paymentDate: '2025-01-22', paymentType: 'Credit Card' },
      { id: '7', externalDocumentNo: 'INV-2024-103', paymentReference: 'PAY-103', paymentAmount: 4715, customerNo: 'C004', customerName: 'Desert Wholesale', paymentDate: '2025-01-25', paymentType: 'Cash' },
      { id: '8', externalDocumentNo: 'INV-2024-104', paymentReference: 'PAY-104', paymentAmount: 4025, customerNo: 'C003', customerName: 'City Mart', paymentDate: '2025-01-28', paymentType: 'Bank Transfer' },
      { id: '9', externalDocumentNo: 'INV-2024-105', paymentReference: 'PAY-105', paymentAmount: 7015, customerNo: 'C005', customerName: 'Riyadh Foods', paymentDate: '2025-02-01', paymentType: 'Cash' },
      { id: '10', externalDocumentNo: 'INV-2024-106', paymentReference: 'PAY-106', paymentAmount: 2760, customerNo: 'C001', customerName: 'Al Noor Trading', paymentDate: '2025-02-02', paymentType: 'Cash' },
      { id: '11', externalDocumentNo: 'INV-2024-107', paymentReference: 'PAY-107', paymentAmount: 5000, customerNo: 'C006', customerName: 'Eastern Traders', paymentDate: '2025-02-05', paymentType: 'Bank Transfer' }
    ],
    salesOrders: [
      { id: '1', documentNo: 'SO-1001', sellToCustomerNo: 'C001', customerName: 'Al Noor Trading', shipmentDate: '2025-02-01', quantity: 150, outstandingQuantity: 0, shippedQuantity: 150, status: 'Shipped', salespersonCode: 'SP01', vanLoadStatus: 'Loaded', assignedVanCode: 'VAN1' },
      { id: '2', documentNo: 'SO-1002', sellToCustomerNo: 'C002', customerName: 'Gulf Retail Co', shipmentDate: '2025-02-02', quantity: 80, outstandingQuantity: 20, shippedQuantity: 60, status: 'Partial', salespersonCode: 'SP02', vanLoadStatus: 'Partially loaded', assignedVanCode: 'VAN1' },
      { id: '3', documentNo: 'SO-1003', sellToCustomerNo: 'C003', customerName: 'City Mart', shipmentDate: '2025-02-04', quantity: 200, outstandingQuantity: 200, shippedQuantity: 0, status: 'Open', salespersonCode: 'SP01', vanLoadStatus: 'Pending load', assignedVanCode: 'VAN1' },
      { id: '4', documentNo: 'SO-1004', sellToCustomerNo: 'C004', customerName: 'Desert Wholesale', shipmentDate: '2025-02-03', quantity: 120, outstandingQuantity: 0, shippedQuantity: 120, status: 'Shipped', salespersonCode: 'SP02' },
      { id: '5', documentNo: 'SO-1005', sellToCustomerNo: 'C005', customerName: 'Riyadh Foods', shipmentDate: '2025-02-05', quantity: 90, outstandingQuantity: 30, shippedQuantity: 60, status: 'Partial', salespersonCode: 'SP01', vanLoadStatus: 'Pending load', assignedVanCode: 'VAN1' },
      { id: '6', documentNo: 'SO-901', sellToCustomerNo: 'C001', customerName: 'Al Noor Trading', shipmentDate: '2025-01-10', quantity: 200, outstandingQuantity: 0, shippedQuantity: 200, status: 'Shipped', salespersonCode: 'SP01' },
      { id: '7', documentNo: 'SO-902', sellToCustomerNo: 'C002', customerName: 'Gulf Retail Co', shipmentDate: '2025-01-12', quantity: 85, outstandingQuantity: 0, shippedQuantity: 85, status: 'Shipped', salespersonCode: 'SP02' },
      { id: '8', documentNo: 'SO-903', sellToCustomerNo: 'C004', customerName: 'Desert Wholesale', shipmentDate: '2025-01-16', quantity: 140, outstandingQuantity: 0, shippedQuantity: 140, status: 'Shipped', salespersonCode: 'SP02' },
      { id: '9', documentNo: 'SO-904', sellToCustomerNo: 'C003', customerName: 'City Mart', shipmentDate: '2025-01-19', quantity: 95, outstandingQuantity: 0, shippedQuantity: 95, status: 'Shipped', salespersonCode: 'SP01' },
      { id: '10', documentNo: 'SO-905', sellToCustomerNo: 'C006', customerName: 'Eastern Traders', shipmentDate: '2025-01-25', quantity: 180, outstandingQuantity: 50, shippedQuantity: 130, status: 'Partial', salespersonCode: 'SP03', vanLoadStatus: 'Partially loaded', assignedVanCode: 'VAN1' }
    ],
    transfersIn: [
      { id: '1', documentNo: 'TI-001', orderNo: 'SO-1001', transferFromCode: 'WH1', transferToCode: 'VAN1', receiptDate: '2025-02-01', itemNo: 'ITEM-A', description: 'Product A', quantity: 100, qtyToReceive: 100, receivedQty: 100, status: 'Received' },
      { id: '2', documentNo: 'TI-002', orderNo: 'SO-1002', transferFromCode: 'WH2', transferToCode: 'VAN1', receiptDate: '2025-02-03', itemNo: 'ITEM-B', description: 'Product B', quantity: 50, qtyToReceive: 50, receivedQty: 30, status: 'Partial' },
      { id: '3', documentNo: 'TI-003', orderNo: 'SO-901', transferFromCode: 'WH1', transferToCode: 'VAN1', receiptDate: '2025-01-15', itemNo: 'ITEM-A', description: 'Product A', quantity: 80, qtyToReceive: 80, receivedQty: 80, status: 'Received' },
      { id: '4', documentNo: 'TI-004', orderNo: 'SO-903', transferFromCode: 'WH2', transferToCode: 'VAN1', receiptDate: '2025-01-22', itemNo: 'ITEM-C', description: 'Product C', quantity: 60, qtyToReceive: 60, receivedQty: 60, status: 'Received' },
      { id: '5', documentNo: 'TI-005', orderNo: 'SO-1003', transferFromCode: 'WH1', transferToCode: 'VAN1', receiptDate: '2025-02-05', itemNo: 'ITEM-B', description: 'Product B', quantity: 40, qtyToReceive: 40, receivedQty: 15, status: 'Partial' }
    ],
    transfersOut: [
      { id: '1', documentNo: 'TO-001', transferFromCode: 'VAN1', transferToCode: 'WH2', shipmentDate: '2025-02-02', itemNo: 'ITEM-C', description: 'Product C', quantity: 25, qtyToShip: 25, shippedQty: 25, status: 'Shipped' },
      { id: '2', documentNo: 'TO-002', transferFromCode: 'VAN1', transferToCode: 'WH1', shipmentDate: '2025-01-18', itemNo: 'ITEM-A', description: 'Product A', quantity: 20, qtyToShip: 20, shippedQty: 20, status: 'Shipped' },
      { id: '3', documentNo: 'TO-003', transferFromCode: 'VAN1', transferToCode: 'WH2', shipmentDate: '2025-01-28', itemNo: 'ITEM-B', description: 'Product B', quantity: 35, qtyToShip: 35, shippedQty: 35, status: 'Shipped' }
    ],
    exceptionsCash: [
      { id: '1', date: '2025-02-05', expected: 500, actual: 480, reason: 'Short count', salespersonCode: 'SP01', status: 'Open' },
      { id: '2', date: '2025-02-04', expected: 1200, actual: 1200, reason: '-', salespersonCode: 'SP02', status: 'Resolved' },
      { id: '3', date: '2025-01-20', expected: 600, actual: 600, reason: '-', salespersonCode: 'SP01', status: 'Resolved' },
      { id: '4', date: '2025-01-25', expected: 800, actual: 785, reason: 'Miscount', salespersonCode: 'SP02', status: 'Resolved' },
      { id: '5', date: '2025-02-06', expected: 4200, actual: 4180, reason: 'Two notes missing', salespersonCode: 'SP02', status: 'Open' }
    ],
    exceptionsInventory: [
      { id: '1', itemNo: 'ITEM-A', locationCode: 'VAN1', expected: 52, actual: 50, reason: 'Damaged', date: '2025-02-05', salespersonCode: 'SP01', status: 'Open' },
      { id: '2', itemNo: 'ITEM-B', locationCode: 'VAN1', expected: 455, actual: 367, reason: 'Shortage', date: '2025-02-04', salespersonCode: 'SP02', status: 'Acknowledged' },
      { id: '3', itemNo: 'ITEM-A', locationCode: 'VAN1', expected: 80, actual: 78, reason: 'Pilot error', date: '2025-01-16', salespersonCode: 'SP01', status: 'Resolved' },
      { id: '4', itemNo: 'ITEM-C', locationCode: 'WH2', expected: 100, actual: 97, reason: 'Damaged in transit', date: '2025-01-24', salespersonCode: 'SP02', status: 'Resolved' }
    ],
    eodReports: [
      { id: '1', date: '2025-02-06', salespersonCode: 'SP01', salespersonName: 'Ahmed Ali', totalSales: 6650, totalInvoices: 3, cashCollected: 5100, creditSales: 1550 },
      { id: '2', date: '2025-02-06', salespersonCode: 'SP02', salespersonName: 'Sara Khan', totalSales: 3200, totalInvoices: 1, cashCollected: 0, creditSales: 3200 },
      { id: '3', date: '2025-02-05', salespersonCode: 'SP01', salespersonName: 'Ahmed Ali', totalSales: 4500, totalInvoices: 2, cashCollected: 3000, creditSales: 1500 },
      { id: '4', date: '2025-02-05', salespersonCode: 'SP02', salespersonName: 'Sara Khan', totalSales: 5800, totalInvoices: 1, cashCollected: 0, creditSales: 5800 },
      { id: '5', date: '2025-02-04', salespersonCode: 'SP01', salespersonName: 'Ahmed Ali', totalSales: 2100, totalInvoices: 1, cashCollected: 2100, creditSales: 0 },
      { id: '6', date: '2025-02-04', salespersonCode: 'SP02', salespersonName: 'Sara Khan', totalSales: 3200, totalInvoices: 1, cashCollected: 0, creditSales: 3200 },
      { id: '7', date: '2025-02-03', salespersonCode: 'SP01', salespersonName: 'Ahmed Ali', totalSales: 6600, totalInvoices: 2, cashCollected: 4500, creditSales: 2100 },
      { id: '8', date: '2025-02-02', salespersonCode: 'SP02', salespersonName: 'Sara Khan', totalSales: 3680, totalInvoices: 1, cashCollected: 0, creditSales: 3680 },
      { id: '9', date: '2025-02-01', salespersonCode: 'SP01', salespersonName: 'Ahmed Ali', totalSales: 5175, totalInvoices: 1, cashCollected: 0, creditSales: 5175 },
      { id: '10', date: '2025-01-28', salespersonCode: 'SP01', salespersonName: 'Ahmed Ali', totalSales: 4025, totalInvoices: 1, cashCollected: 4025, creditSales: 0 },
      { id: '11', date: '2025-01-28', salespersonCode: 'SP03', salespersonName: 'Omar Hassan', totalSales: 10235, totalInvoices: 1, cashCollected: 0, creditSales: 10235 },
      { id: '12', date: '2025-01-25', salespersonCode: 'SP01', salespersonName: 'Ahmed Ali', totalSales: 2760, totalInvoices: 1, cashCollected: 2760, creditSales: 0 },
      { id: '13', date: '2025-01-22', salespersonCode: 'SP01', salespersonName: 'Ahmed Ali', totalSales: 7015, totalInvoices: 1, cashCollected: 7015, creditSales: 0 },
      { id: '14', date: '2025-01-20', salespersonCode: 'SP01', salespersonName: 'Ahmed Ali', totalSales: 5980, totalInvoices: 1, cashCollected: 5980, creditSales: 0 },
      { id: '15', date: '2025-01-18', salespersonCode: 'SP01', salespersonName: 'Ahmed Ali', totalSales: 4025, totalInvoices: 1, cashCollected: 2000, creditSales: 2025 },
      { id: '16', date: '2025-01-15', salespersonCode: 'SP02', salespersonName: 'Sara Khan', totalSales: 7935, totalInvoices: 2, cashCollected: 4715, creditSales: 3220 },
      { id: '17', date: '2025-01-10', salespersonCode: 'SP01', salespersonName: 'Ahmed Ali', totalSales: 5175, totalInvoices: 1, cashCollected: 0, creditSales: 5175 }
    ],
    inventory: [
      { id: '1', itemNo: 'ITEM-A', locationCode: 'VAN1', remainingQuantity: 48, unitOfMeasureCode: 'PCS' },
      { id: '2', itemNo: 'ITEM-B', locationCode: 'VAN1', remainingQuantity: 367, unitOfMeasureCode: 'PCS' },
      { id: '3', itemNo: 'ITEM-C', locationCode: 'WH2', remainingQuantity: 100, unitOfMeasureCode: 'PCS' },
      { id: '4', itemNo: 'ITEM-A', locationCode: 'WH1', remainingQuantity: 1200, unitOfMeasureCode: 'PCS' },
      { id: '5', itemNo: 'ITEM-B', locationCode: 'WH1', remainingQuantity: 800, unitOfMeasureCode: 'PCS' },
      { id: '6', itemNo: 'ITEM-C', locationCode: 'VAN1', remainingQuantity: 35, unitOfMeasureCode: 'PCS' },
      { id: '7', itemNo: 'ITEM-D', locationCode: 'WH2', remainingQuantity: 450, unitOfMeasureCode: 'PCS' }
    ],
    stockCounts: [
      { id: '1', docNumber: 'SC-001', createDate: '2025-02-05', inspector: 'SP01', location: 'VAN1', status: 'Submitted', items: [{ itemNo: 'ITEM-A', counted: 50 }, { itemNo: 'ITEM-B', counted: 365 }] },
      { id: '2', docNumber: 'SC-002', createDate: '2025-01-20', inspector: 'SP02', location: 'WH1', status: 'Approved', items: [{ itemNo: 'ITEM-A', counted: 1180 }, { itemNo: 'ITEM-B', counted: 795 }] },
      { id: '3', docNumber: 'SC-003', createDate: '2025-01-28', inspector: 'SP01', location: 'VAN1', status: 'Submitted', items: [{ itemNo: 'ITEM-A', counted: 52 }, { itemNo: 'ITEM-B', counted: 370 }] }
    ],
    activities: [],
    // Plan: Real-time execution
    repStatus: [
      { repCode: 'SP01', repName: 'Ahmed Ali', status: 'On route', currentStop: 'C001 Al Noor Trading', nextStop: 'C003 City Mart', completedVisits: 2, plannedVisits: 5, lastSync: '2025-02-07T10:30:00' },
      { repCode: 'SP02', repName: 'Sara Khan', status: 'At customer', currentStop: 'C002 Gulf Retail Co', nextStop: null, completedVisits: 1, plannedVisits: 3, lastSync: '2025-02-07T10:25:00' },
      { repCode: 'SP03', repName: 'Omar Hassan', status: 'Break', currentStop: '-', nextStop: 'C006 Eastern Traders', completedVisits: 0, plannedVisits: 4, lastSync: '2025-02-07T09:00:00' }
    ],
    plannedVisits: [
      { id: '1', repCode: 'SP01', date: '2025-02-07', customerNo: 'C001', customerName: 'Al Noor Trading', sequence: 1, status: 'Completed', plannedTime: '09:00', actualTime: '09:15' },
      { id: '2', repCode: 'SP01', date: '2025-02-07', customerNo: 'C003', customerName: 'City Mart', sequence: 2, status: 'In progress', plannedTime: '10:00', actualTime: null },
      { id: '3', repCode: 'SP01', date: '2025-02-07', customerNo: 'C001', customerName: 'Al Noor Trading', sequence: 3, status: 'Pending', plannedTime: '11:00', actualTime: null },
      { id: '4', repCode: 'SP02', date: '2025-02-07', customerNo: 'C002', customerName: 'Gulf Retail Co', sequence: 1, status: 'Completed', plannedTime: '09:30', actualTime: '09:35' },
      { id: '5', repCode: 'SP01', date: '2025-02-06', customerNo: 'C005', customerName: 'Riyadh Foods', sequence: 1, status: 'Completed', plannedTime: '09:00', actualTime: '09:10' },
      { id: '6', repCode: 'SP01', date: '2025-02-06', customerNo: 'C001', customerName: 'Al Noor Trading', sequence: 2, status: 'Completed', plannedTime: '11:00', actualTime: '11:05' },
      { id: '7', repCode: 'SP02', date: '2025-02-05', customerNo: 'C004', customerName: 'Desert Wholesale', sequence: 1, status: 'Completed', plannedTime: '10:00', actualTime: '10:20' }
    ],
    alerts: [
      { id: '1', type: 'late_start', repCode: 'SP01', message: 'SP01 started 15 min late', time: '2025-02-07T09:15:00', read: false },
      { id: '2', type: 'exception', repCode: 'SP01', message: 'Cash exception submitted', time: '2025-02-07T10:00:00', read: false },
      { id: '3', type: 'low_stock', repCode: 'SP02', message: 'ITEM-B low stock in VAN1', time: '2025-02-07T09:45:00', read: true },
      { id: '4', type: 'payment', repCode: 'SP01', message: 'Large payment recorded PAY-004', time: '2025-02-07T09:30:00', read: true },
      { id: '5', type: 'late_start', repCode: 'SP02', message: 'SP02 started 10 min late', time: '2025-02-06T09:10:00', read: true },
      { id: '6', type: 'exception', repCode: 'SP02', message: 'Inventory variance at VAN1', time: '2025-02-05T14:00:00', read: true }
    ],
    sessionLog: [
      { id: '1', repCode: 'SP01', event: 'login', detail: null, time: '2025-02-07T08:55:00' },
      { id: '2', repCode: 'SP01', event: 'order_sync', detail: 'SO-1001', time: '2025-02-07T09:20:00' },
      { id: '3', repCode: 'SP01', event: 'payment_post', detail: 'PAY-003', time: '2025-02-07T09:25:00' },
      { id: '4', repCode: 'SP02', event: 'login', detail: null, time: '2025-02-07T08:50:00' },
      { id: '5', repCode: 'SP01', event: 'login', detail: null, time: '2025-02-06T08:52:00' },
      { id: '6', repCode: 'SP01', event: 'payment_post', detail: 'PAY-002', time: '2025-02-06T10:15:00' },
      { id: '7', repCode: 'SP02', event: 'login', detail: null, time: '2025-02-06T08:48:00' },
      { id: '8', repCode: 'SP03', event: 'login', detail: null, time: '2025-02-07T08:58:00' }
    ],
    // Territory & route
    territories: [
      { id: '1', code: 'T-NORTH', name: 'North Territory', repCode: 'SP01', customerCount: 3 },
      { id: '2', code: 'T-SOUTH', name: 'South Territory', repCode: 'SP02', customerCount: 2 },
      { id: '3', code: 'T-EAST', name: 'East Territory', repCode: 'SP03', customerCount: 1 }
    ],
    dailyRoutes: [
      { id: '1', repCode: 'SP01', date: '2025-02-07', stops: ['C001', 'C003', 'C001'], stopCoordinates: [{ customerCode: 'C001', lat: 24.7136, lng: 46.6753 }, { customerCode: 'C003', lat: 24.7336, lng: 46.6953 }, { customerCode: 'C001', lat: 24.7136, lng: 46.6753 }], status: 'In progress' },
      { id: '2', repCode: 'SP02', date: '2025-02-07', stops: ['C002'], stopCoordinates: [{ customerCode: 'C002', lat: 24.7236, lng: 46.6853 }], status: 'In progress' },
      { id: '3', repCode: 'SP01', date: '2025-02-06', stops: ['C005', 'C001'], stopCoordinates: [{ customerCode: 'C005', lat: 24.7536, lng: 46.7153 }, { customerCode: 'C001', lat: 24.7136, lng: 46.6753 }], status: 'Completed' },
      { id: '4', repCode: 'SP02', date: '2025-02-06', stops: ['C004', 'C002'], stopCoordinates: [{ customerCode: 'C004', lat: 24.7436, lng: 46.7053 }, { customerCode: 'C002', lat: 24.7236, lng: 46.6853 }], status: 'Completed' },
      { id: '5', repCode: 'SP01', date: '2025-02-05', stops: ['C003', 'C001', 'C005'], stopCoordinates: [{ customerCode: 'C003', lat: 24.7336, lng: 46.6953 }, { customerCode: 'C001', lat: 24.7136, lng: 46.6753 }, { customerCode: 'C005', lat: 24.7536, lng: 46.7153 }], status: 'Completed' },
      { id: '6', repCode: 'SP02', date: '2025-02-05', stops: ['C004'], stopCoordinates: [{ customerCode: 'C004', lat: 24.7436, lng: 46.7053 }], status: 'Completed' },
      { id: '7', repCode: 'SP01', date: '2025-02-04', stops: ['C001', 'C003'], stopCoordinates: [{ customerCode: 'C001', lat: 24.7136, lng: 46.6753 }, { customerCode: 'C003', lat: 24.7336, lng: 46.6953 }], status: 'Completed' },
      { id: '8', repCode: 'SP03', date: '2025-02-07', stops: ['C006'], stopCoordinates: [{ customerCode: 'C006', lat: 24.7636, lng: 46.7253 }], status: 'Open' }
    ],
    routeActuals: [
      { routeId: '1', stopSequence: 1, plannedTime: '09:00', actualArrival: '09:15', actualDeparture: '09:45', adherence: 'Late' },
      { routeId: '1', stopSequence: 2, plannedTime: '10:00', actualArrival: '10:05', actualDeparture: null, adherence: 'On time' },
      { routeId: '3', stopSequence: 1, plannedTime: '09:00', actualArrival: '09:10', actualDeparture: '09:50', adherence: 'Late' }
    ],
    // Targets & KPIs
    targets: [
      { id: '1', repCode: 'SP01', period: '2025-02', revenueTarget: 50000, visitsTarget: 60, newAccountsTarget: 2, collectionTargetPct: 85 },
      { id: '2', repCode: 'SP02', period: '2025-02', revenueTarget: 30000, visitsTarget: 40, newAccountsTarget: 1, collectionTargetPct: 80 },
      { id: '3', repCode: 'SP03', period: '2025-02', revenueTarget: 25000, visitsTarget: 30, newAccountsTarget: 1, collectionTargetPct: 82 },
      { id: '4', repCode: 'SP01', period: '2025-01', revenueTarget: 45000, visitsTarget: 55, newAccountsTarget: 1, collectionTargetPct: 85 },
      { id: '5', repCode: 'SP02', period: '2025-01', revenueTarget: 28000, visitsTarget: 38, newAccountsTarget: 0, collectionTargetPct: 80 }
    ],
    // Finance: reconciliation, float
    paymentReconciliation: [
      { paymentId: '1', bankRef: 'BANK-001', reconciled: true, reconciledAt: '2025-02-06', reconciledBy: 'admin' },
      { paymentId: '2', bankRef: 'BANK-002', reconciled: true, reconciledAt: '2025-02-07', reconciledBy: 'admin' },
      { paymentId: '3', bankRef: null, reconciled: false, reconciledAt: null, reconciledBy: null },
      { paymentId: '4', bankRef: null, reconciled: false, reconciledAt: null, reconciledBy: null },
      { paymentId: '5', bankRef: 'BANK-105', reconciled: true, reconciledAt: '2025-01-22', reconciledBy: 'admin' },
      { paymentId: '6', bankRef: 'BANK-106', reconciled: true, reconciledAt: '2025-01-23', reconciledBy: 'admin' },
      { paymentId: '7', bankRef: 'BANK-107', reconciled: true, reconciledAt: '2025-01-26', reconciledBy: 'admin' },
      { paymentId: '8', bankRef: 'BANK-108', reconciled: true, reconciledAt: '2025-01-29', reconciledBy: 'admin' },
      { paymentId: '9', bankRef: 'BANK-109', reconciled: true, reconciledAt: '2025-02-02', reconciledBy: 'admin' },
      { paymentId: '10', bankRef: 'BANK-110', reconciled: true, reconciledAt: '2025-02-03', reconciledBy: 'admin' },
      { paymentId: '11', bankRef: null, reconciled: false, reconciledAt: null, reconciledBy: null }
    ],
    cashFloat: [
      { id: '1', repCode: 'SP01', date: '2025-02-07', openingFloat: 500, closingFloat: null, expectedCash: 5100, actualCash: null, status: 'Open' },
      { id: '2', repCode: 'SP02', date: '2025-02-07', openingFloat: 300, closingFloat: null, expectedCash: 0, actualCash: null, status: 'Open' },
      { id: '3', repCode: 'SP01', date: '2025-02-06', openingFloat: 500, closingFloat: 500, expectedCash: 5100, actualCash: 5100, status: 'Closed' },
      { id: '4', repCode: 'SP02', date: '2025-02-06', openingFloat: 300, closingFloat: 300, expectedCash: 4200, actualCash: 4180, status: 'Closed' },
      { id: '5', repCode: 'SP01', date: '2025-02-05', openingFloat: 500, closingFloat: 500, expectedCash: 3000, actualCash: 3000, status: 'Closed' },
      { id: '6', repCode: 'SP01', date: '2025-01-20', openingFloat: 500, closingFloat: 500, expectedCash: 5980, actualCash: 5980, status: 'Closed' },
      { id: '7', repCode: 'SP02', date: '2025-01-22', openingFloat: 300, closingFloat: 300, expectedCash: 3220, actualCash: 3220, status: 'Closed' }
    ],
    // Products, pricing, promotions
    products: [
      { id: '1', itemNo: 'ITEM-A', description: 'Product A', unitOfMeasureCode: 'PCS', category: 'Beverage' },
      { id: '2', itemNo: 'ITEM-B', description: 'Product B', unitOfMeasureCode: 'PCS', category: 'Snacks' },
      { id: '3', itemNo: 'ITEM-C', description: 'Product C', unitOfMeasureCode: 'PCS', category: 'Beverage' },
      { id: '4', itemNo: 'ITEM-D', description: 'Product D', unitOfMeasureCode: 'PCS', category: 'Dairy' },
      { id: '5', itemNo: 'ITEM-E', description: 'Product E', unitOfMeasureCode: 'BOX', category: 'Snacks' }
    ],
    customerPricing: [
      { id: '1', customerNo: 'C001', itemNo: 'ITEM-A', price: 12.5, effectiveFrom: '2025-01-01', effectiveTo: null },
      { id: '2', customerNo: 'C002', itemNo: 'ITEM-A', price: 11, effectiveFrom: '2025-01-01', effectiveTo: null },
      { id: '3', customerNo: 'C001', itemNo: 'ITEM-B', price: 8.5, effectiveFrom: '2025-01-01', effectiveTo: null },
      { id: '4', customerNo: 'C003', itemNo: 'ITEM-A', price: 12, effectiveFrom: '2025-02-01', effectiveTo: null },
      { id: '5', customerNo: 'C004', itemNo: 'ITEM-B', price: 8, effectiveFrom: '2025-01-15', effectiveTo: null }
    ],
    promotions: [
      { id: '1', code: 'PROMO-FEB', name: 'February discount', type: 'Discount', value: 10, startDate: '2025-02-01', endDate: '2025-02-28', status: 'Active', approvedBy: 'admin' },
      { id: '2', code: 'PROMO-JAN', name: 'January clearance', type: 'Discount', value: 15, startDate: '2025-01-01', endDate: '2025-01-31', status: 'Inactive', approvedBy: 'admin' },
      { id: '3', code: 'BULK-Q1', name: 'Q1 bulk buy', type: 'Volume', value: 5, startDate: '2025-01-01', endDate: '2025-03-31', status: 'Active', approvedBy: 'manager' }
    ],
    priceAuditLog: [
      { id: '1', itemNo: 'ITEM-A', customerNo: 'C001', oldPrice: 12, newPrice: 12.5, changedBy: 'admin', changedAt: '2025-01-15' }
    ],
    // Returns, lost sales
    returnsDamages: [
      { id: '1', type: 'Damage', date: '2025-02-05', customerNo: 'C001', itemNo: 'ITEM-A', quantity: 2, reason: 'Damaged', orderNo: 'SO-1001' },
      { id: '2', type: 'Return', date: '2025-01-22', customerNo: 'C002', itemNo: 'ITEM-B', quantity: 5, reason: 'Wrong product', orderNo: 'SO-902' },
      { id: '3', type: 'Damage', date: '2025-02-01', customerNo: 'C004', itemNo: 'ITEM-A', quantity: 1, reason: 'Expired', orderNo: 'SO-1004' }
    ],
    lostSales: [
      { id: '1', date: '2025-02-06', repCode: 'SP01', customerNo: 'C003', itemNo: 'ITEM-B', quantity: 10, reason: 'Out of stock' },
      { id: '2', date: '2025-01-18', repCode: 'SP02', customerNo: 'C004', itemNo: 'ITEM-C', quantity: 25, reason: 'Out of stock' },
      { id: '3', date: '2025-02-03', repCode: 'SP01', customerNo: 'C005', itemNo: 'ITEM-D', quantity: 15, reason: 'Not in van' }
    ],
    // Customer hierarchy, approval, visit plan
    customerHierarchy: [],
    newAccountApprovals: [
      { id: '1', name: 'New Store XYZ', phoneNo: '+966500000001', postCode: '99999', submittedBy: 'SP01', submittedAt: '2025-02-06', status: 'Pending' },
      { id: '2', name: 'Central Mart LLC', phoneNo: '+966500000002', postCode: '88888', submittedBy: 'SP02', submittedAt: '2025-02-05', status: 'Approved' },
      { id: '3', name: 'West Distribution', phoneNo: '+966500000003', postCode: '77777', submittedBy: 'SP03', submittedAt: '2025-01-30', status: 'Rejected' }
    ],
    visitPlans: [
      { customerNo: 'C001', frequency: '2', unit: 'per_week', lastVisit: '2025-02-06', nextDue: '2025-02-08' },
      { customerNo: 'C002', frequency: '1', unit: 'per_week', lastVisit: '2025-02-05', nextDue: '2025-02-12' },
      { customerNo: 'C003', frequency: '2', unit: 'per_week', lastVisit: '2025-02-05', nextDue: '2025-02-07' },
      { customerNo: 'C004', frequency: '1', unit: 'per_week', lastVisit: '2025-02-06', nextDue: '2025-02-13' },
      { customerNo: 'C005', frequency: '2', unit: 'per_week', lastVisit: '2025-02-06', nextDue: '2025-02-09' },
      { customerNo: 'C006', frequency: '1', unit: 'per_week', lastVisit: '2025-01-28', nextDue: '2025-02-11' }
    ],
    // Audit & compliance
    auditTrail: [
      { id: '1', action: 'order_sync', entityType: 'SalesOrder', entityId: 'SO-1001', user: 'SP01', time: '2025-02-07T09:20:00' },
      { id: '2', action: 'payment_post', entityType: 'Payment', entityId: 'PAY-003', user: 'SP01', time: '2025-02-07T09:25:00' },
      { id: '3', action: 'payment_post', entityType: 'Payment', entityId: 'PAY-004', user: 'admin', time: '2025-02-07T10:00:00' },
      { id: '4', action: 'order_sync', entityType: 'SalesOrder', entityId: 'SO-1004', user: 'SP02', time: '2025-02-04T11:30:00' },
      { id: '5', action: 'payment_post', entityType: 'Payment', entityId: 'PAY-107', user: 'SP03', time: '2025-02-05T14:00:00' },
      { id: '6', action: 'invoice_create', entityType: 'Invoice', entityId: 'INV-2025-006', user: 'manager', time: '2025-02-06T09:00:00' }
    ],
    complianceReports: [
      { repCode: 'SP01', period: '2025-02', visitCompliancePct: 92, paymentOnVisitPct: 88, routeAdherencePct: 85 },
      { repCode: 'SP02', period: '2025-02', visitCompliancePct: 95, paymentOnVisitPct: 90, routeAdherencePct: 90 },
      { repCode: 'SP03', period: '2025-02', visitCompliancePct: 88, paymentOnVisitPct: 85, routeAdherencePct: 82 },
      { repCode: 'SP01', period: '2025-01', visitCompliancePct: 90, paymentOnVisitPct: 86, routeAdherencePct: 88 },
      { repCode: 'SP02', period: '2025-01', visitCompliancePct: 93, paymentOnVisitPct: 91, routeAdherencePct: 89 }
    ],
    // Config & admin
    config: [
      { key: 'default_payment_terms', value: 'NET14' },
      { key: 'approval_limit_amount', value: '5000' },
      { key: 'alert_late_start_minutes', value: '15' }
    ],
    adminAuditLog: [
      { id: '1', action: 'user_created', detail: 'user: manager', by: 'admin', time: '2025-02-01T10:00:00' },
      { id: '2', action: 'config_updated', detail: 'key: approval_limit_amount', by: 'admin', time: '2025-01-15T14:30:00' },
      { id: '3', action: 'user_created', detail: 'user: viewer', by: 'admin', time: '2025-01-20T09:00:00' },
      { id: '4', action: 'config_updated', detail: 'key: alert_late_start_minutes', by: 'manager', time: '2025-02-05T11:00:00' }
    ],
    mobileAppUsers: [
      { id: '1', repCode: 'SP01', appUserId: 'sp01_device_1', lastLogin: '2025-02-07T08:55:00', enabled: true },
      { id: '2', repCode: 'SP02', appUserId: 'sp02_device_1', lastLogin: '2025-02-07T08:50:00', enabled: true },
      { id: '3', repCode: 'SP03', appUserId: 'sp03_device_1', lastLogin: '2025-02-07T08:58:00', enabled: true }
    ],
    // Fleet & commissions
    vans: [
      { id: '1', code: 'VAN1', name: 'Van Stock 1', licensePlate: 'ABC-1234', model: 'Ford Transit', year: '2023', status: 'Active', notes: '' },
      { id: '2', code: 'VAN2', name: 'Van Stock 2', licensePlate: 'XYZ-5678', model: 'Mercedes Sprinter', year: '2022', status: 'Active', notes: '' },
      { id: '3', code: 'VAN3', name: 'Van Stock 3', licensePlate: 'DEF-9012', model: 'Ford Transit', year: '2024', status: 'Maintenance', notes: 'Under repair' }
    ],
    vanAssignments: [
      { id: '1', vanCode: 'VAN1', salespersonCode: 'SP01', assignedDate: '2025-01-01', unassignedDate: null, status: 'Active', notes: '' },
      { id: '2', vanCode: 'VAN2', salespersonCode: 'SP02', assignedDate: '2025-01-01', unassignedDate: null, status: 'Active', notes: '' },
      { id: '3', vanCode: 'VAN1', salespersonCode: 'SP03', assignedDate: '2024-12-01', unassignedDate: '2024-12-31', status: 'Completed', notes: 'Reassigned to SP01' }
    ],
    commissions: [
      { id: '1', salespersonCode: 'SP01', period: '2025-02', salesAmount: 6650, commissionRate: 5.0, commissionAmount: 332.5, status: 'Pending', approvedBy: null, approvedAt: null, paidAt: null, paymentReference: null, notes: '' },
      { id: '2', salespersonCode: 'SP02', period: '2025-02', salesAmount: 3200, commissionRate: 5.0, commissionAmount: 160.0, status: 'Approved', approvedBy: 'admin', approvedAt: '2025-02-07', paidAt: null, paymentReference: null, notes: '' },
      { id: '3', salespersonCode: 'SP01', period: '2025-01', salesAmount: 45000, commissionRate: 5.0, commissionAmount: 2250.0, status: 'Paid', approvedBy: 'admin', approvedAt: '2025-02-01', paidAt: '2025-02-05', paymentReference: 'PAY-COMM-001', notes: '' },
      { id: '4', salespersonCode: 'SP02', period: '2025-01', salesAmount: 28000, commissionRate: 5.0, commissionAmount: 1400.0, status: 'Paid', approvedBy: 'admin', approvedAt: '2025-02-01', paidAt: '2025-02-05', paymentReference: 'PAY-COMM-002', notes: '' },
      { id: '5', salespersonCode: 'SP03', period: '2025-01', salesAmount: 10235, commissionRate: 5.0, commissionAmount: 511.75, status: 'Paid', approvedBy: 'admin', approvedAt: '2025-02-01', paidAt: '2025-02-05', paymentReference: 'PAY-COMM-003', notes: '' }
    ]
  };

  function nextId(collection) {
    const items = db[collection];
    if (!items.length) return '1';
    const max = Math.max(...items.map(x => (x.id ? parseInt(x.id, 10) : 0)));
    return String(max + 1);
  }

  function nextCustomerNo() {
    const nums = db.customers.map(c => parseInt((c.no || '').replace(/\D/g, '') || '0', 10));
    const max = Math.max(0, ...nums);
    return 'C' + String(max + 1).padStart(3, '0');
  }

  function nextInvoiceNo() {
    const nums = db.invoices.map(i => {
      const m = (i.no || '').match(/-(\d+)$/);
      return m ? parseInt(m[1], 10) : 0;
    });
    const max = Math.max(0, ...nums);
    return 'INV-2025-' + String(max + 1).padStart(3, '0');
  }

  function nextPaymentRef() {
    const nums = db.payments.map(p => {
      const m = (p.paymentReference || '').match(/(\d+)$/);
      return m ? parseInt(m[1], 10) : 0;
    });
    const max = Math.max(0, ...nums);
    return 'PAY-' + String(max + 1).padStart(3, '0');
  }

  function refreshActivities() {
    db.activities = [];
    const add = (type, title, subtitle, date, id) => db.activities.push({ type, title, subtitle, date, id });
    db.invoices.slice().sort((a, b) => (b.postingDate || '').localeCompare(a.postingDate || '')).slice(0, 5).forEach(inv => add('invoice', 'Invoice ' + inv.no, inv.sellToCustomerName + ' - ' + inv.amount + ' SAR', inv.postingDate, inv.id));
    db.payments.slice().sort((a, b) => (b.paymentDate || '').localeCompare(a.paymentDate || '')).slice(0, 5).forEach(p => add('payment', 'Payment ' + p.paymentReference, p.customerName + ' - ' + p.paymentAmount + ' SAR', p.paymentDate, p.id));
    db.activities.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    db.activities.length = Math.min(10, db.activities.length);
  }

  const api = {
    getUsers() { return [...db.users]; },
    getUserByUsername(username) { return db.users.find(u => u.username === username) || null; },
    getUserById(id) { return (db.users || []).find(u => u.id === id) || null; },
    addUser(data) {
      const id = nextId('users');
      const username = (data.username || '').trim().toLowerCase();
      if (db.users.some(u => (u.username || '').toLowerCase() === username)) return null;
      const user = { id, username, password: data.password || '', name: data.name || '', role: data.role || 'viewer' };
      db.users.push(user);
      save();
      return user;
    },
    updateUser(id, data) {
      const u = db.users.find(x => x.id === id);
      if (!u) return null;
      if (data.name !== undefined) u.name = data.name;
      if (data.password !== undefined && data.password !== '') u.password = data.password;
      if (data.role !== undefined) u.role = data.role;
      save();
      return u;
    },
    getSalespersons() { return [...db.salespersons]; },
    getLocations() { return [...db.locations]; },

    getCustomers(filters = {}) {
      let list = [...db.customers];
      if (filters.salespersonCode) list = list.filter(c => c.salespersonCode === filters.salespersonCode);
      if (filters.locationCode) list = list.filter(c => c.locationCode === filters.locationCode);
      if (filters.search) {
        const s = (filters.search || '').toLowerCase();
        list = list.filter(c => (c.no || '').toLowerCase().includes(s) || (c.name || '').toLowerCase().includes(s));
      }
      return list;
    },
    getCustomerByNo(no) { return db.customers.find(c => c.no === no) || null; },
    getCustomerById(id) { return db.customers.find(c => c.id === id) || null; },

    addCustomer(data) {
      const no = data.no || nextCustomerNo();
      const id = nextId('customers');
      const customer = {
        id, no,
        name: data.name || '',
        name2: data.name2 || '',
        phoneNo: data.phoneNo || '',
        postCode: data.postCode || '',
        locationCode: data.locationCode || db.locations[0]?.code || '',
        salespersonCode: data.salespersonCode || db.salespersons[0]?.code || '',
        balanceLcy: Number(data.balanceLcy) || 0,
        creditLimitLcy: Number(data.creditLimitLcy) || 0,
        blocked: data.blocked || '',
        lastDateModified: new Date().toISOString().slice(0, 10)
      };
      db.customers.push(customer);
      refreshActivities();
      save();
      return customer;
    },
    updateCustomer(idOrNo, data) {
      const c = db.customers.find(x => x.id === idOrNo || x.no === idOrNo);
      if (!c) return null;
      if (data.name !== undefined) c.name = data.name;
      if (data.name2 !== undefined) c.name2 = data.name2;
      if (data.phoneNo !== undefined) c.phoneNo = data.phoneNo;
      if (data.postCode !== undefined) c.postCode = data.postCode;
      if (data.locationCode !== undefined) c.locationCode = data.locationCode;
      if (data.salespersonCode !== undefined) c.salespersonCode = data.salespersonCode;
      if (data.creditLimitLcy !== undefined) c.creditLimitLcy = Number(data.creditLimitLcy);
      if (data.blocked !== undefined) c.blocked = data.blocked;
      c.lastDateModified = new Date().toISOString().slice(0, 10);
      refreshActivities();
      save();
      return c;
    },

    getInvoices(filters = {}) {
      let list = [...db.invoices];
      if (filters.customerNo) list = list.filter(i => i.sellToCustomerNo === filters.customerNo);
      if (filters.salespersonCode) list = list.filter(i => i.salespersonCode === filters.salespersonCode);
      if (filters.dateFrom) list = list.filter(i => (i.postingDate || '') >= filters.dateFrom);
      if (filters.dateTo) list = list.filter(i => (i.postingDate || '') <= filters.dateTo);
      if (filters.search) {
        const s = (filters.search || '').toLowerCase();
        list = list.filter(i => (i.no || '').toLowerCase().includes(s) || (i.sellToCustomerName || '').toLowerCase().includes(s));
      }
      return list.sort((a, b) => (b.postingDate || '').localeCompare(a.postingDate || ''));
    },
    getInvoiceById(id) { return db.invoices.find(i => i.id === id) || null; },
    getInvoiceByNo(no) { return db.invoices.find(i => i.no === no) || null; },

    addInvoice(data) {
      const customer = api.getCustomerByNo(data.sellToCustomerNo) || api.getCustomerById(data.sellToCustomerNo);
      const customerNo = customer ? customer.no : (data.sellToCustomerNo || '');
      const customerName = customer ? customer.name : (data.sellToCustomerName || '');
      const amount = Number(data.amount) || 0;
      const amountIncludingVat = Number(data.amountIncludingVat) || amount * 1.15;
      const id = nextId('invoices');
      const no = data.no || nextInvoiceNo();
      const inv = {
        id, no,
        orderNo: data.orderNo || ('SO-' + id),
        sellToCustomerNo: customerNo,
        sellToCustomerName: customerName,
        amount,
        amountIncludingVat,
        remainingAmount: amountIncludingVat,
        postingDate: data.postingDate || new Date().toISOString().slice(0, 10),
        salespersonCode: data.salespersonCode || db.salespersons[0]?.code || '',
        dueDate: data.dueDate || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        currencyCode: data.currencyCode || 'SAR'
      };
      db.invoices.push(inv);
      if (customer) customer.balanceLcy = (customer.balanceLcy || 0) + amountIncludingVat;
      refreshActivities();
      save();
      return inv;
    },
    updateInvoice(id, data) {
      const inv = db.invoices.find(i => i.id === id);
      if (!inv) return null;
      if (data.postingDate !== undefined) inv.postingDate = data.postingDate;
      if (data.salespersonCode !== undefined) inv.salespersonCode = data.salespersonCode;
      if (data.amount !== undefined || data.amountIncludingVat !== undefined) {
        const newAmount = Number(data.amountIncludingVat !== undefined ? data.amountIncludingVat : data.amount) || inv.amount;
        const amountIncludingVat = data.amountIncludingVat !== undefined ? Number(data.amountIncludingVat) : newAmount * 1.15;
        const paid = db.payments.filter(p => p.externalDocumentNo === inv.no).reduce((s, p) => s + (p.paymentAmount || 0), 0);
        inv.amount = newAmount;
        inv.amountIncludingVat = amountIncludingVat;
        inv.remainingAmount = Math.max(0, amountIncludingVat - paid);
      }
      refreshActivities();
      save();
      return inv;
    },

    getPayments(filters = {}) {
      let list = [...db.payments];
      if (filters.customerNo) list = list.filter(p => p.customerNo === filters.customerNo);
      if (filters.dateFrom) list = list.filter(p => (p.paymentDate || '') >= filters.dateFrom);
      if (filters.dateTo) list = list.filter(p => (p.paymentDate || '') <= filters.dateTo);
      return list.sort((a, b) => (b.paymentDate || '').localeCompare(a.paymentDate || ''));
    },

    addPayment(data) {
      const inv = api.getInvoiceByNo(data.externalDocumentNo) || api.getInvoiceById(data.externalDocumentNo);
      const amount = Number(data.paymentAmount) || 0;
      const id = nextId('payments');
      const payment = {
        id,
        externalDocumentNo: data.externalDocumentNo || (inv ? inv.no : ''),
        paymentReference: data.paymentReference || nextPaymentRef(),
        paymentAmount: amount,
        customerNo: inv ? inv.sellToCustomerNo : (data.customerNo || ''),
        customerName: inv ? inv.sellToCustomerName : (data.customerName || ''),
        paymentDate: data.paymentDate || new Date().toISOString().slice(0, 10),
        paymentType: data.paymentType || 'Cash'
      };
      db.payments.push(payment);
      if (inv) {
        inv.remainingAmount = Math.max(0, (inv.remainingAmount || inv.amountIncludingVat) - amount);
      }
      const cust = inv ? api.getCustomerByNo(inv.sellToCustomerNo) : null;
      if (cust) cust.balanceLcy = Math.max(0, (cust.balanceLcy || 0) - amount);
      refreshActivities();
      save();
      return payment;
    },

    getSalesOrders(filters = {}) {
      let list = [...db.salesOrders];
      if (filters.customerNo) list = list.filter(o => o.sellToCustomerNo === filters.customerNo);
      if (filters.salespersonCode) list = list.filter(o => o.salespersonCode === filters.salespersonCode);
      if (filters.status) list = list.filter(o => (o.status || '').toLowerCase() === (filters.status || '').toLowerCase());
      return list.sort((a, b) => (b.shipmentDate || '').localeCompare(a.shipmentDate || ''));
    },
    getSalesOrderById(id) { return db.salesOrders.find(o => o.id === id) || null; },
    getOrdersToLoadIntoVan() {
      return (db.salesOrders || []).filter(o =>
        (o.status === 'Open' || o.status === 'Partial') && (o.vanLoadStatus !== 'Loaded')
      );
    },
    addSalesOrder(data) {
      const customer = api.getCustomerByNo(data.sellToCustomerNo) || api.getCustomerById(data.sellToCustomerNo);
      const id = nextId('salesOrders');
      const documentNo = data.documentNo || ('SO-' + (1000 + parseInt(id, 10)));
      const qty = Number(data.quantity) || 0;
      const shipped = Number(data.shippedQuantity) || 0;
      const status = data.status || (shipped >= qty ? 'Shipped' : shipped > 0 ? 'Partial' : 'Open');
      const o = {
        id, documentNo,
        sellToCustomerNo: customer ? customer.no : (data.sellToCustomerNo || ''),
        customerName: customer ? customer.name : (data.customerName || ''),
        shipmentDate: data.shipmentDate || new Date().toISOString().slice(0, 10),
        quantity: qty,
        outstandingQuantity: Math.max(0, qty - shipped),
        shippedQuantity: shipped,
        status,
        salespersonCode: data.salespersonCode || db.salespersons[0]?.code || ''
      };
      db.salesOrders.push(o);
      save();
      return o;
    },
    updateSalesOrder(id, data) {
      const o = db.salesOrders.find(x => x.id === id);
      if (!o) return null;
      if (data.shipmentDate !== undefined) o.shipmentDate = data.shipmentDate;
      if (data.quantity !== undefined) { o.quantity = Number(data.quantity); o.outstandingQuantity = Math.max(0, o.quantity - (o.shippedQuantity || 0)); }
      if (data.shippedQuantity !== undefined) { o.shippedQuantity = Number(data.shippedQuantity); o.outstandingQuantity = Math.max(0, (o.quantity || 0) - o.shippedQuantity); o.status = o.shippedQuantity >= (o.quantity || 0) ? 'Shipped' : o.shippedQuantity > 0 ? 'Partial' : 'Open'; }
      if (data.status !== undefined) o.status = data.status;
      if (data.salespersonCode !== undefined) o.salespersonCode = data.salespersonCode;
      if (data.vanLoadStatus !== undefined) o.vanLoadStatus = data.vanLoadStatus;
      if (data.assignedVanCode !== undefined) o.assignedVanCode = data.assignedVanCode;
      save();
      return o;
    },

    getTransfersIn() { return [...db.transfersIn]; },
    getTransfersInToVan() { return (db.transfersIn || []).filter(t => t.transferToCode && (t.transferToCode === 'VAN1' || String(t.transferToCode).startsWith('VAN'))); },
    getTransfersOut() { return [...db.transfersOut]; },
    getTransferInById(id) { return (db.transfersIn || []).find(t => t.id === id) || null; },
    getTransferOutById(id) { return (db.transfersOut || []).find(t => t.id === id) || null; },
    addTransferIn(data) {
      const id = nextId('transfersIn');
      const fromCode = data.transferFromCode || (db.locations[0] && db.locations[0].code) || 'WH1';
      const toCode = data.transferToCode || 'VAN1';
      const qty = Number(data.quantity) || 0;
      const received = Number(data.receivedQty) || 0;
      const status = received >= qty ? 'Received' : received > 0 ? 'Partial' : 'Pending';
      const item = db.products && db.products.find(p => p.itemNo === (data.itemNo || '')) ? data.itemNo : (db.products && db.products[0] ? db.products[0].itemNo : 'ITEM-A');
      const desc = (db.products && db.products.find(p => p.itemNo === item)) ? db.products.find(p => p.itemNo === item).description : (data.description || '');
      const t = { id, documentNo: data.documentNo || ('TI-' + String(id).padStart(3, '0')), transferFromCode: fromCode, transferToCode: toCode, receiptDate: data.receiptDate || new Date().toISOString().slice(0, 10), itemNo: item, description: desc, quantity: qty, qtyToReceive: qty, receivedQty: received, status };
      if (data.orderNo) t.orderNo = data.orderNo;
      db.transfersIn.push(t);
      save();
      return t;
    },
    addTransferOut(data) {
      const id = nextId('transfersOut');
      const fromCode = data.transferFromCode || 'VAN1';
      const toCode = data.transferToCode || (db.locations[0] && db.locations[0].code) || 'WH1';
      const qty = Number(data.quantity) || 0;
      const shipped = Number(data.shippedQty) || 0;
      const status = shipped >= qty ? 'Shipped' : 'Pending';
      const item = db.products && db.products.find(p => p.itemNo === (data.itemNo || '')) ? data.itemNo : (db.products && db.products[0] ? db.products[0].itemNo : 'ITEM-A');
      const desc = (db.products && db.products.find(p => p.itemNo === item)) ? db.products.find(p => p.itemNo === item).description : (data.description || '');
      const t = { id, documentNo: data.documentNo || ('TO-' + String(id).padStart(3, '0')), transferFromCode: fromCode, transferToCode: toCode, shipmentDate: data.shipmentDate || new Date().toISOString().slice(0, 10), itemNo: item, description: desc, quantity: qty, qtyToShip: qty, shippedQty: shipped, status };
      db.transfersOut.push(t);
      save();
      return t;
    },
    updateTransferIn(id, data) {
      const t = (db.transfersIn || []).find(x => x.id === id);
      if (!t) return null;
      if (data.receivedQty !== undefined) { t.receivedQty = Number(data.receivedQty); t.status = t.receivedQty >= (t.quantity || 0) ? 'Received' : t.receivedQty > 0 ? 'Partial' : 'Pending'; }
      if (data.status !== undefined) t.status = data.status;
      save();
      return t;
    },
    updateTransferOut(id, data) {
      const t = (db.transfersOut || []).find(x => x.id === id);
      if (!t) return null;
      if (data.shippedQty !== undefined) { t.shippedQty = Number(data.shippedQty); t.status = t.shippedQty >= (t.quantity || 0) ? 'Shipped' : 'Pending'; }
      if (data.status !== undefined) t.status = data.status;
      save();
      return t;
    },

    getExceptionsCash() { return [...db.exceptionsCash]; },
    getExceptionsInventory() { return [...db.exceptionsInventory]; },
    updateExceptionCash(id, update) {
      const e = db.exceptionsCash.find(x => x.id === id);
      if (e && update.status !== undefined) e.status = update.status;
      if (e && update.notes !== undefined) e.notes = update.notes;
      save();
      return e;
    },
    updateExceptionInventory(id, update) {
      const e = db.exceptionsInventory.find(x => x.id === id);
      if (e && update.status !== undefined) e.status = update.status;
      if (e && update.notes !== undefined) e.notes = update.notes;
      save();
      return e;
    },

    getEodReports(filters = {}) {
      let list = [...db.eodReports];
      if (filters.salespersonCode) list = list.filter(r => r.salespersonCode === filters.salespersonCode);
      if (filters.dateFrom) list = list.filter(r => (r.date || '') >= filters.dateFrom);
      if (filters.dateTo) list = list.filter(r => (r.date || '') <= filters.dateTo);
      return list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    },

    getInventory() { return [...db.inventory]; },
    getStockCounts() { return [...db.stockCounts]; },

    getActivities() {
      refreshActivities();
      return [...db.activities];
    },

    getDashboardStats() {
      // Use fixed reference date so dashboard chart/MTD always align with seed historical data (mockup)
      const referenceDate = new Date('2025-02-07T12:00:00');
      const now = referenceDate;
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const monthStart = y + '-' + m + '-01';
      const invInMonth = db.invoices.filter(i => i.postingDate && i.postingDate >= monthStart);
      const payInMonth = db.payments.filter(p => p.paymentDate && p.paymentDate >= monthStart);
      const totalSales = invInMonth.reduce((s, i) => s + (i.amountIncludingVat || i.amount || 0), 0);
      const totalPayments = payInMonth.reduce((s, p) => s + (p.paymentAmount || 0), 0);
      const last7Days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().slice(0, 10);
        const daySales = db.invoices.filter(inv => inv.postingDate === dateStr).reduce((s, inv) => s + (inv.amount || 0), 0);
        last7Days.push({ date: dateStr, sales: daySales, label: dateStr.slice(5) });
      }
      return {
        totalSales: Math.round(totalSales * 100) / 100,
        totalInvoices: invInMonth.length,
        totalPayments: payInMonth.length,
        totalPaymentsAmount: Math.round(totalPayments * 100) / 100,
        customersCount: db.customers.length,
        ordersCount: db.salesOrders.length,
        last7Days
      };
    },

    getRepStatus() { return [...db.repStatus]; },
    getPlannedVisits(filters) {
      let list = [...db.plannedVisits];
      if (filters && filters.repCode) list = list.filter(v => v.repCode === filters.repCode);
      if (filters && filters.date) list = list.filter(v => v.date === filters.date);
      return list.sort((a, b) => (a.sequence || 0) - (b.sequence || 0));
    },
    getAlerts(filters) {
      let list = [...db.alerts];
      if (filters && filters.read === false) list = list.filter(a => !a.read);
      return list.sort((a, b) => (b.time || '').localeCompare(a.time || ''));
    },
    markAlertRead(id) { const a = db.alerts.find(x => x.id === id); if (a) a.read = true; save(); return a; },
    getSessionLog(filters) {
      let list = [...db.sessionLog];
      if (filters && filters.repCode) list = list.filter(l => l.repCode === filters.repCode);
      return list.sort((a, b) => (b.time || '').localeCompare(a.time || ''));
    },

    getTerritories() { return [...db.territories]; },
    getTerritoryById(id) { return db.territories.find(t => t.id === id) || null; },
    addTerritory(data) {
      const id = nextId('territories');
      const code = data.code || ('T-' + id);
      const customerCount = db.customers.filter(c => c.salespersonCode === (data.repCode || db.salespersons[0]?.code)).length;
      const t = { id, code, name: data.name || '', repCode: data.repCode || db.salespersons[0]?.code || '', customerCount };
      db.territories.push(t);
      save();
      return t;
    },
    updateTerritory(id, data) {
      const t = db.territories.find(x => x.id === id);
      if (!t) return null;
      if (data.name !== undefined) t.name = data.name;
      if (data.repCode !== undefined) { t.repCode = data.repCode; t.customerCount = db.customers.filter(c => c.salespersonCode === data.repCode).length; }
      save();
      return t;
    },
    getDailyRoutes(filters) {
      let list = [...db.dailyRoutes];
      if (filters && filters.date) list = list.filter(r => r.date === filters.date);
      if (filters && filters.repCode) list = list.filter(r => r.repCode === filters.repCode);
      return list;
    },
    getDailyRouteById(id) { return (db.dailyRoutes || []).find(r => r.id === id) || null; },
    getRouteActuals(routeId) { return (db.routeActuals || []).filter(r => r.routeId === routeId); },
    addDailyRoute(data) {
      const id = nextId('dailyRoutes');
      const r = { id, repCode: data.repCode || db.salespersons[0]?.code || '', date: data.date || new Date().toISOString().slice(0, 10), stops: data.stops || [], stopCoordinates: data.stopCoordinates || [], status: data.status || 'Open' };
      db.dailyRoutes.push(r);
      save();
      return r;
    },
    updateDailyRoute(id, data) {
      const r = db.dailyRoutes.find(x => x.id === id);
      if (!r) return null;
      if (data.repCode !== undefined) r.repCode = data.repCode;
      if (data.date !== undefined) r.date = data.date;
      if (data.stops !== undefined) r.stops = Array.isArray(data.stops) ? data.stops : (data.stops ? String(data.stops).split(',').map(s => s.trim()).filter(Boolean) : []);
      if (data.stopCoordinates !== undefined) r.stopCoordinates = Array.isArray(data.stopCoordinates) ? data.stopCoordinates : [];
      if (data.status !== undefined) r.status = data.status;
      save();
      return r;
    },
    getWorkload() {
      const byRep = {};
      db.customers.forEach(c => {
        const r = c.salespersonCode || '';
        if (!byRep[r]) byRep[r] = { repCode: r, repName: (db.salespersons.find(s => s.code === r) || {}).name || r, customerCount: 0 };
        byRep[r].customerCount++;
      });
      return Object.values(byRep);
    },

    getTargets(filters) {
      let list = [...db.targets];
      if (filters && filters.repCode) list = list.filter(t => t.repCode === filters.repCode);
      if (filters && filters.period) list = list.filter(t => t.period === filters.period);
      return list;
    },
    getPerformanceSummary(period) {
      const targets = db.targets.filter(t => t.period === period);
      const invInPeriod = db.invoices.filter(i => (i.postingDate || '').slice(0, 7) === period);
      const payInPeriod = db.payments.filter(p => (p.paymentDate || '').slice(0, 7) === period);
      return targets.map(t => {
        const repInvoices = invInPeriod.filter(i => i.salespersonCode === t.repCode);
        const repPayments = payInPeriod.filter(p => db.invoices.find(inv => inv.no === p.externalDocumentNo && inv.salespersonCode === t.repCode));
        const revenue = repInvoices.reduce((s, i) => s + (i.amount || 0), 0);
        const collected = repPayments.reduce((s, p) => s + (p.paymentAmount || 0), 0);
        const totalOutstanding = repInvoices.reduce((s, i) => s + (i.remainingAmount || 0), 0);
        const collectionPct = (revenue > 0 && (revenue - totalOutstanding) > 0) ? Math.round((collected / revenue) * 100) : 0;
        return {
          repCode: t.repCode,
          repName: (db.salespersons.find(s => s.code === t.repCode) || {}).name || t.repCode,
          revenueTarget: t.revenueTarget,
          revenueActual: Math.round(revenue * 100) / 100,
          achievementPct: t.revenueTarget ? Math.round((revenue / t.revenueTarget) * 100) : 0,
          collectionTargetPct: t.collectionTargetPct,
          collectionActualPct: collectionPct
        };
      });
    },
    addTarget(data) {
      const id = nextId('targets');
      const t = { id, repCode: data.repCode || db.salespersons[0]?.code || '', period: data.period || new Date().toISOString().slice(0, 7), revenueTarget: Number(data.revenueTarget) || 0, visitsTarget: Number(data.visitsTarget) || 0, newAccountsTarget: Number(data.newAccountsTarget) || 0, collectionTargetPct: Number(data.collectionTargetPct) || 80 };
      db.targets.push(t);
      save();
      return t;
    },
    updateTarget(id, data) {
      const t = db.targets.find(x => x.id === id);
      if (!t) return null;
      if (data.revenueTarget !== undefined) t.revenueTarget = Number(data.revenueTarget);
      if (data.visitsTarget !== undefined) t.visitsTarget = Number(data.visitsTarget);
      if (data.newAccountsTarget !== undefined) t.newAccountsTarget = Number(data.newAccountsTarget);
      if (data.collectionTargetPct !== undefined) t.collectionTargetPct = Number(data.collectionTargetPct);
      save();
      return t;
    },

    getReceivablesAging() {
      const today = new Date().toISOString().slice(0, 10);
      const buckets = { current: 0, days30: 0, days60: 0, days90: 0, over90: 0 };
      const byCustomer = {};
      db.invoices.forEach(inv => {
        const rem = inv.remainingAmount || 0;
        if (rem <= 0) return;
        const due = inv.dueDate || inv.postingDate || today;
        const days = Math.floor((new Date(today) - new Date(due)) / 86400000);
        if (days <= 0) buckets.current += rem;
        else if (days <= 30) buckets.days30 += rem;
        else if (days <= 60) buckets.days60 += rem;
        else if (days <= 90) buckets.days90 += rem;
        else buckets.over90 += rem;
        const ckey = inv.sellToCustomerNo;
        if (!byCustomer[ckey]) byCustomer[ckey] = { customerNo: ckey, customerName: inv.sellToCustomerName, total: 0, current: 0, days30: 0, days60: 0, days90: 0, over90: 0 };
        byCustomer[ckey].total += rem;
        if (days <= 0) byCustomer[ckey].current += rem;
        else if (days <= 30) byCustomer[ckey].days30 += rem;
        else if (days <= 60) byCustomer[ckey].days60 += rem;
        else if (days <= 90) byCustomer[ckey].days90 += rem;
        else byCustomer[ckey].over90 += rem;
      });
      return { buckets, byCustomer: Object.values(byCustomer).sort((a, b) => b.total - a.total) };
    },
    getPaymentReconciliation() {
      return db.payments.map(p => {
        const rec = (db.paymentReconciliation || []).find(r => r.paymentId === p.id);
        return { ...p, reconciled: rec ? rec.reconciled : false, bankRef: rec ? rec.bankRef : null, reconciledBy: rec ? rec.reconciledBy : null };
      });
    },
    setPaymentReconciled(paymentId, bankRef, reconciledBy) {
      let rec = (db.paymentReconciliation || []).find(r => r.paymentId === paymentId);
      if (!rec) { rec = { paymentId, bankRef: null, reconciled: false, reconciledAt: null, reconciledBy: null }; db.paymentReconciliation.push(rec); }
      rec.bankRef = bankRef;
      rec.reconciled = true;
      rec.reconciledAt = new Date().toISOString().slice(0, 10);
      rec.reconciledBy = reconciledBy;
      save();
      return rec;
    },
    getCashFloat(filters) {
      let list = [...(db.cashFloat || [])];
      if (filters && filters.date) list = list.filter(f => f.date === filters.date);
      if (filters && filters.repCode) list = list.filter(f => f.repCode === filters.repCode);
      return list;
    },
    updateCashFloatClosing(repCode, date, closingFloat, actualCash) {
      const f = (db.cashFloat || []).find(x => x.repCode === repCode && x.date === date);
      if (!f) return null;
      f.closingFloat = closingFloat != null ? Number(closingFloat) : f.closingFloat;
      f.actualCash = actualCash != null ? Number(actualCash) : f.actualCash;
      f.status = 'Closed';
      save();
      return f;
    },

    getProducts() { return [...db.products]; },
    getProductByItemNo(itemNo) { return (db.products || []).find(p => p.itemNo === itemNo) || null; },
    addProduct(data) {
      const id = nextId('products');
      const itemNo = data.itemNo || ('ITEM-' + id);
      const p = { id, itemNo, description: data.description || '', unitOfMeasureCode: data.unitOfMeasureCode || 'PCS', category: data.category || '' };
      db.products.push(p);
      save();
      return p;
    },
    updateProduct(idOrItemNo, data) {
      const p = db.products.find(x => x.id === idOrItemNo || x.itemNo === idOrItemNo);
      if (!p) return null;
      if (data.description !== undefined) p.description = data.description;
      if (data.unitOfMeasureCode !== undefined) p.unitOfMeasureCode = data.unitOfMeasureCode;
      if (data.category !== undefined) p.category = data.category;
      save();
      return p;
    },
    getCustomerPricing(filters) {
      let list = [...(db.customerPricing || [])];
      if (filters && filters.customerNo) list = list.filter(p => p.customerNo === filters.customerNo);
      if (filters && filters.itemNo) list = list.filter(p => p.itemNo === filters.itemNo);
      return list;
    },
    addCustomerPricing(data) {
      const id = nextId('customerPricing');
      const p = { id, customerNo: data.customerNo || '', itemNo: data.itemNo || '', price: Number(data.price) || 0, effectiveFrom: data.effectiveFrom || new Date().toISOString().slice(0, 10), effectiveTo: data.effectiveTo || null };
      db.customerPricing.push(p);
      save();
      return p;
    },
    updateCustomerPricing(id, data) {
      const p = db.customerPricing.find(x => x.id === id);
      if (!p) return null;
      if (data.price !== undefined) p.price = Number(data.price);
      if (data.effectiveFrom !== undefined) p.effectiveFrom = data.effectiveFrom;
      if (data.effectiveTo !== undefined) p.effectiveTo = data.effectiveTo;
      save();
      return p;
    },
    getPromotions(filters) {
      let list = [...(db.promotions || [])];
      if (filters && filters.status) list = list.filter(p => (p.status || '').toLowerCase() === (filters.status || '').toLowerCase());
      return list;
    },
    addPromotion(data) {
      const id = nextId('promotions');
      const code = data.code || ('PROMO-' + id);
      const p = { id, code, name: data.name || '', type: data.type || 'Discount', value: Number(data.value) || 0, startDate: data.startDate || '', endDate: data.endDate || '', status: data.status || 'Active', approvedBy: data.approvedBy || 'admin' };
      db.promotions.push(p);
      save();
      return p;
    },
    updatePromotion(id, data) {
      const p = db.promotions.find(x => x.id === id);
      if (!p) return null;
      if (data.name !== undefined) p.name = data.name;
      if (data.value !== undefined) p.value = Number(data.value);
      if (data.startDate !== undefined) p.startDate = data.startDate;
      if (data.endDate !== undefined) p.endDate = data.endDate;
      if (data.status !== undefined) p.status = data.status;
      save();
      return p;
    },
    getPriceAuditLog(filters) {
      let list = [...(db.priceAuditLog || [])];
      if (filters && filters.customerNo) list = list.filter(l => l.customerNo === filters.customerNo);
      return list.sort((a, b) => (b.changedAt || '').localeCompare(a.changedAt || ''));
    },
    getReturnsDamages(filters) {
      let list = [...(db.returnsDamages || [])];
      if (filters && filters.customerNo) list = list.filter(r => r.customerNo === filters.customerNo);
      if (filters && filters.type) list = list.filter(r => (r.type || '') === filters.type);
      return list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    },
    getReturnDamageById(id) { return (db.returnsDamages || []).find(r => r.id === id) || null; },
    addReturnDamage(data) {
      if (!db.returnsDamages) db.returnsDamages = [];
      const id = nextId('returnsDamages');
      const r = {
        id,
        type: data.type || 'Return',
        date: data.date || new Date().toISOString().slice(0, 10),
        customerNo: data.customerNo || '',
        itemNo: data.itemNo || '',
        quantity: Number(data.quantity) || 0,
        reason: data.reason || '',
        orderNo: data.orderNo || null,
        status: data.status || 'Pending',
        notes: data.notes || ''
      };
      db.returnsDamages.push(r);
      save();
      return r;
    },
    updateReturnDamage(id, data) {
      const r = (db.returnsDamages || []).find(x => x.id === id);
      if (!r) return null;
      if (data.type !== undefined) r.type = data.type;
      if (data.date !== undefined) r.date = data.date;
      if (data.customerNo !== undefined) r.customerNo = data.customerNo;
      if (data.itemNo !== undefined) r.itemNo = data.itemNo;
      if (data.quantity !== undefined) r.quantity = Number(data.quantity);
      if (data.reason !== undefined) r.reason = data.reason;
      if (data.orderNo !== undefined) r.orderNo = data.orderNo;
      if (data.status !== undefined) r.status = data.status;
      if (data.notes !== undefined) r.notes = data.notes;
      save();
      return r;
    },
    getLostSales(filters) {
      let list = [...(db.lostSales || [])];
      if (filters && filters.repCode) list = list.filter(l => l.repCode === filters.repCode);
      return list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    },

    getNewAccountApprovals() { return [...(db.newAccountApprovals || [])]; },
    approveNewAccount(id, approved) {
      const a = (db.newAccountApprovals || []).find(x => x.id === id);
      if (a) { a.status = approved ? 'Approved' : 'Rejected'; save(); }
      return a;
    },
    getVisitPlans(filters) {
      let list = [...(db.visitPlans || [])];
      if (filters && filters.customerNo) list = list.filter(v => v.customerNo === filters.customerNo);
      return list;
    },
    addVisitPlan(data) {
      const customerNo = data.customerNo || '';
      if ((db.visitPlans || []).find(v => v.customerNo === customerNo)) return null;
      const v = { customerNo, frequency: String(data.frequency || '1'), unit: data.unit || 'per_week', lastVisit: data.lastVisit || new Date().toISOString().slice(0, 10), nextDue: data.nextDue || new Date().toISOString().slice(0, 10) };
      db.visitPlans.push(v);
      save();
      return v;
    },
    updateVisitPlan(customerNo, data) {
      const v = (db.visitPlans || []).find(x => x.customerNo === customerNo);
      if (!v) return null;
      if (data.frequency !== undefined) v.frequency = String(data.frequency);
      if (data.unit !== undefined) v.unit = data.unit;
      if (data.lastVisit !== undefined) v.lastVisit = data.lastVisit;
      if (data.nextDue !== undefined) v.nextDue = data.nextDue;
      save();
      return v;
    },

    getAuditTrail(filters) {
      let list = [...(db.auditTrail || [])];
      if (filters && filters.entityType) list = list.filter(a => a.entityType === filters.entityType);
      return list.sort((a, b) => (b.time || '').localeCompare(a.time || ''));
    },
    getComplianceReports(filters) {
      let list = [...(db.complianceReports || [])];
      if (filters && filters.repCode) list = list.filter(c => c.repCode === filters.repCode);
      return list;
    },

    getConfig() { return [...(db.config || [])]; },
    getConfigValue(key) { const c = (db.config || []).find(x => x.key === key); return c ? c.value : null; },
    setConfig(key, value) {
      let c = (db.config || []).find(x => x.key === key);
      if (!c) { c = { key, value }; db.config.push(c); } else c.value = value;
      save();
      return c;
    },
    getAdminAuditLog() { return [...(db.adminAuditLog || [])].sort((a, b) => (b.time || '').localeCompare(a.time || '')); },
    getMobileAppUsers() { return [...(db.mobileAppUsers || [])]; },
    addMobileAppUser(data) {
      const id = nextId('mobileAppUsers');
      const repCode = data.repCode || (db.salespersons[0] && db.salespersons[0].code) || '';
      const appUserId = (data.appUserId || '').trim() || (repCode.toLowerCase().replace(/\s/g, '') + '_device_1');
      const m = { id, repCode, appUserId, lastLogin: null, enabled: data.enabled !== false };
      db.mobileAppUsers = db.mobileAppUsers || [];
      db.mobileAppUsers.push(m);
      save();
      return m;
    },
    updateMobileAppUser(id, data) {
      const m = (db.mobileAppUsers || []).find(x => x.id === id);
      if (!m) return null;
      if (data.repCode !== undefined) m.repCode = data.repCode;
      if (data.appUserId !== undefined) m.appUserId = String(data.appUserId).trim() || m.appUserId;
      if (data.enabled !== undefined) m.enabled = !!data.enabled;
      save();
      return m;
    },
    setMobileAppUserEnabled(id, enabled) {
      const u = (db.mobileAppUsers || []).find(x => x.id === id);
      if (u) { u.enabled = enabled; save(); }
      return u;
    },

    // Fleet: Vans
    getVans() { return [...(db.vans || [])]; },
    getVanById(id) { return (db.vans || []).find(v => v.id === id) || null; },
    getVanByCode(code) { return (db.vans || []).find(v => v.code === code) || null; },
    addVan(data) {
      const id = nextId('vans');
      const v = {
        id,
        code: data.code || '',
        name: data.name || '',
        licensePlate: data.licensePlate || '',
        model: data.model || '',
        year: data.year || '',
        status: data.status || 'Active',
        notes: data.notes || ''
      };
      db.vans = db.vans || [];
      db.vans.push(v);
      save();
      return v;
    },
    updateVan(id, data) {
      const v = (db.vans || []).find(x => x.id === id);
      if (!v) return null;
      if (data.code !== undefined) v.code = data.code;
      if (data.name !== undefined) v.name = data.name;
      if (data.licensePlate !== undefined) v.licensePlate = data.licensePlate;
      if (data.model !== undefined) v.model = data.model;
      if (data.year !== undefined) v.year = data.year;
      if (data.status !== undefined) v.status = data.status;
      if (data.notes !== undefined) v.notes = data.notes;
      save();
      return v;
    },

    // Fleet: Van assignments
    getVanAssignments(filters = {}) {
      let list = [...(db.vanAssignments || [])];
      if (filters.vanCode) list = list.filter(a => a.vanCode === filters.vanCode);
      if (filters.salespersonCode) list = list.filter(a => a.salespersonCode === filters.salespersonCode);
      if (filters.status) list = list.filter(a => (a.status || '') === filters.status);
      return list;
    },
    getVanAssignmentById(id) { return (db.vanAssignments || []).find(a => a.id === id) || null; },
    getActiveAssignmentForVan(vanCode) {
      return (db.vanAssignments || []).find(a => a.vanCode === vanCode && a.status === 'Active') || null;
    },
    addVanAssignment(data) {
      const id = nextId('vanAssignments');
      const a = {
        id,
        vanCode: data.vanCode || '',
        salespersonCode: data.salespersonCode || '',
        assignedDate: data.assignedDate || new Date().toISOString().slice(0, 10),
        unassignedDate: null,
        status: 'Active',
        notes: data.notes || ''
      };
      db.vanAssignments = db.vanAssignments || [];
      db.vanAssignments.push(a);
      save();
      return a;
    },
    updateVanAssignment(id, data) {
      const a = (db.vanAssignments || []).find(x => x.id === id);
      if (!a) return null;
      if (data.vanCode !== undefined) a.vanCode = data.vanCode;
      if (data.salespersonCode !== undefined) a.salespersonCode = data.salespersonCode;
      if (data.assignedDate !== undefined) a.assignedDate = data.assignedDate;
      if (data.unassignedDate !== undefined) a.unassignedDate = data.unassignedDate;
      if (data.status !== undefined) a.status = data.status;
      if (data.notes !== undefined) a.notes = data.notes;
      save();
      return a;
    },
    unassignVan(vanCode, unassignedDate) {
      const active = (db.vanAssignments || []).find(a => a.vanCode === vanCode && a.status === 'Active');
      if (active) {
        active.unassignedDate = unassignedDate || new Date().toISOString().slice(0, 10);
        active.status = 'Completed';
        save();
      }
      return active;
    },

    // Commissions
    getCommissions(filters = {}) {
      let list = [...(db.commissions || [])];
      if (filters.salespersonCode) list = list.filter(c => c.salespersonCode === filters.salespersonCode);
      if (filters.period) list = list.filter(c => c.period === filters.period);
      if (filters.status) list = list.filter(c => (c.status || '') === filters.status);
      return list.sort((a, b) => (b.period || '').localeCompare(a.period || '') || (b.id - a.id));
    },
    getCommissionById(id) { return (db.commissions || []).find(c => c.id === id) || null; },
    calculateCommission(salespersonCode, period) {
      const invInPeriod = db.invoices.filter(i =>
        i.salespersonCode === salespersonCode &&
        (i.postingDate || '').slice(0, 7) === period
      );
      const salesAmount = invInPeriod.reduce((s, i) => s + (i.amount || 0), 0);
      const commissionRate = 5.0;
      const commissionAmount = salesAmount * commissionRate / 100;
      return { salesAmount, commissionRate, commissionAmount };
    },
    addCommission(data) {
      const id = nextId('commissions');
      const c = {
        id,
        salespersonCode: data.salespersonCode || '',
        period: data.period || '',
        salesAmount: Number(data.salesAmount) || 0,
        commissionRate: Number(data.commissionRate) || 5.0,
        commissionAmount: Number(data.commissionAmount) || 0,
        status: data.status || 'Pending',
        approvedBy: data.approvedBy || null,
        approvedAt: data.approvedAt || null,
        paidAt: data.paidAt || null,
        paymentReference: data.paymentReference || null,
        notes: data.notes || ''
      };
      db.commissions = db.commissions || [];
      db.commissions.push(c);
      save();
      return c;
    },
    updateCommission(id, data) {
      const c = (db.commissions || []).find(x => x.id === id);
      if (!c) return null;
      if (data.salesAmount !== undefined) c.salesAmount = Number(data.salesAmount);
      if (data.commissionRate !== undefined) c.commissionRate = Number(data.commissionRate);
      if (data.commissionAmount !== undefined) c.commissionAmount = Number(data.commissionAmount);
      if (data.status !== undefined) c.status = data.status;
      if (data.approvedBy !== undefined) c.approvedBy = data.approvedBy;
      if (data.approvedAt !== undefined) c.approvedAt = data.approvedAt;
      if (data.paidAt !== undefined) c.paidAt = data.paidAt;
      if (data.paymentReference !== undefined) c.paymentReference = data.paymentReference;
      if (data.notes !== undefined) c.notes = data.notes;
      save();
      return c;
    },
    approveCommission(id, approvedBy) {
      const c = (db.commissions || []).find(x => x.id === id);
      if (!c) return null;
      c.status = 'Approved';
      c.approvedBy = approvedBy || 'admin';
      c.approvedAt = new Date().toISOString().slice(0, 10);
      save();
      return c;
    },
    markCommissionPaid(id, paymentReference) {
      const c = (db.commissions || []).find(x => x.id === id);
      if (!c) return null;
      c.status = 'Paid';
      c.paidAt = new Date().toISOString().slice(0, 10);
      c.paymentReference = paymentReference || null;
      save();
      return c;
    }
  };

  function save() {
    try {
      global.localStorage && global.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (e) {}
  }

  function load() {
    try {
      if (global.localStorage) {
        const raw = global.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          Object.keys(parsed).forEach(k => { if (db[k]) db[k] = parsed[k]; });
        }
      }
    } catch (e) {}
    
    // Migration: Ensure seed invoices for 2026-02 exist for commission calculation
    if (!db.invoices) db.invoices = [];
    const seedInvoices2026 = [
      { id: '15', no: 'INV-2026-001', orderNo: 'SO-2001', sellToCustomerNo: 'C001', sellToCustomerName: 'Al Noor Trading', amount: 8000, amountIncludingVat: 9200, remainingAmount: 0, postingDate: '2026-02-03', salespersonCode: 'SP01', dueDate: '2026-02-17', currencyCode: 'SAR' },
      { id: '16', no: 'INV-2026-002', orderNo: 'SO-2002', sellToCustomerNo: 'C002', sellToCustomerName: 'Gulf Retail Co', amount: 5200, amountIncludingVat: 5980, remainingAmount: 1200, postingDate: '2026-02-05', salespersonCode: 'SP02', dueDate: '2026-02-19', currencyCode: 'SAR' },
      { id: '17', no: 'INV-2026-003', orderNo: 'SO-2003', sellToCustomerNo: 'C006', sellToCustomerName: 'Eastern Traders', amount: 10400, amountIncludingVat: 11960, remainingAmount: 0, postingDate: '2026-02-10', salespersonCode: 'SP03', dueDate: '2026-02-24', currencyCode: 'SAR' }
    ];
    
    let addedAny = false;
    seedInvoices2026.forEach(seedInv => {
      const exists = db.invoices.find(inv => inv.id === seedInv.id || inv.no === seedInv.no);
      if (!exists) {
        db.invoices.push(seedInv);
        addedAny = true;
      }
    });
    
    if (addedAny) {
      save(); // Save if we added any new invoices
    }
  }

  load();
  refreshActivities();

  global.Database = api;
})(typeof window !== 'undefined' ? window : this);
