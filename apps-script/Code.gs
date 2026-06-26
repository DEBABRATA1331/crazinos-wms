/**
 * CRAZiNOS WMS — Google Apps Script Backend
 * Deploy as Web App: Execute as "Me", Access "Anyone"
 * Paste this entire file into your Apps Script project and redeploy.
 */

// ─── Sheet Names ──────────────────────────────────────────────
const SHEETS = {
  Products:       'Products',
  RawMaterials:   'RawMaterials',
  Vendors:        'Vendors',
  PurchaseOrders: 'PurchaseOrders',
  POItems:        'PurchaseOrderItems',
  Inbound:        'Inbound',
  Outbound:       'Outbound',
  StockMovements: 'StockMovements',
  Users:          'Users',
  SalesOrders:    'SalesOrders',
};

// ─── CORS Headers ─────────────────────────────────────────────
function corsResponse(data) {
  const output = ContentService.createTextOutput(JSON.stringify(data));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}

// ─── GET Handler ─────────────────────────────────────────────
function doGet(e) {
  try {
    const action = e.parameter.action;
    switch (action) {
      case 'getProducts':       return corsResponse({ data: readSheet(SHEETS.Products) });
      case 'getRawMaterials':   return corsResponse({ data: readSheet(SHEETS.RawMaterials) });
      case 'getVendors':        return corsResponse({ data: readSheet(SHEETS.Vendors) });
      case 'getPurchaseOrders': return corsResponse({ data: readSheet(SHEETS.PurchaseOrders) });
      case 'getPOItems':        return corsResponse({ data: readSheet(SHEETS.POItems).filter(r => r.PONumber === e.parameter.poNumber) });
      case 'getInbound':        return corsResponse({ data: readSheet(SHEETS.Inbound) });
      case 'getOutbound':       return corsResponse({ data: readSheet(SHEETS.Outbound) });
      case 'getSalesOrders':    return corsResponse({ data: readSheet(SHEETS.SalesOrders) });
      case 'getStockMovements': return corsResponse({ data: readSheet(SHEETS.StockMovements) });
      case 'getUsers':          return corsResponse({ data: readSheet(SHEETS.Users).map(u => ({ ...u, Password: undefined })) });
      case 'getDashboardStats': return corsResponse({ data: getDashboardStats() });
      default:                  return corsResponse({ error: 'Unknown action: ' + action });
    }
  } catch(err) {
    return corsResponse({ error: err.message });
  }
}

// ─── POST Handler ────────────────────────────────────────────
function doPost(e) {
  try {
    const body   = JSON.parse(e.postData.contents);
    const action = body.action;

    switch (action) {
      // Products
      case 'addProduct':        return corsResponse(appendRow(SHEETS.Products, body.data));
      case 'updateProduct':     return corsResponse(updateRow(SHEETS.Products, 'ProductID', body.data));
      case 'deleteProduct':     return corsResponse(deleteRow(SHEETS.Products, 'ProductID', body.id));

      // Raw Materials
      case 'addRawMaterial':    return corsResponse(appendRow(SHEETS.RawMaterials, body.data));
      case 'updateRawMaterial': return corsResponse(updateRow(SHEETS.RawMaterials, 'MaterialID', body.data));
      case 'deleteRawMaterial': return corsResponse(deleteRow(SHEETS.RawMaterials, 'MaterialID', body.id));

      // Vendors
      case 'addVendor':         return corsResponse(appendRow(SHEETS.Vendors, body.data));
      case 'updateVendor':      return corsResponse(updateRow(SHEETS.Vendors, 'VendorID', body.data));
      case 'deleteVendor':      return corsResponse(deleteRow(SHEETS.Vendors, 'VendorID', body.id));

      // Purchase Orders
      case 'addPurchaseOrder':  return corsResponse(addPurchaseOrder(body.data));
      case 'updatePOStatus':    return corsResponse(updateRow(SHEETS.PurchaseOrders, 'PONumber', body.data));
      case 'deletePurchaseOrder': return corsResponse(deleteRow(SHEETS.PurchaseOrders, 'PONumber', body.id));

      // Inbound
      case 'addInbound':        return corsResponse(addInbound(body.data));
      case 'approveInbound':    return corsResponse(approveInbound(body.data));
      case 'deleteInbound':     return corsResponse(deleteRow(SHEETS.Inbound, 'InboundID', body.id));

      // Outbound
      case 'addOutbound':       return corsResponse(addOutbound(body.data));
      case 'dispatchOutbound':  return corsResponse(dispatchOutbound(body.data));
      case 'deleteOutbound':    return corsResponse(deleteRow(SHEETS.Outbound, 'OutboundID', body.id));

      // Sales Orders
      case 'addSalesOrder':     return corsResponse(addSalesOrder(body.data));
      case 'updateSOStatus':    return corsResponse(updateRow(SHEETS.SalesOrders, 'SONumber', body.data));
      case 'deleteSalesOrder':  return corsResponse(deleteRow(SHEETS.SalesOrders, 'SONumber', body.id));

      // Stock
      case 'addStockMovement':  return corsResponse(appendRow(SHEETS.StockMovements, body.data));
      case 'adjustStock':       return corsResponse(adjustStock(body.data));

      // Users
      case 'addUser':           return corsResponse(appendRow(SHEETS.Users, body.data));
      case 'updateUser':        return corsResponse(updateRow(SHEETS.Users, 'UserID', body.data));
      case 'deleteUser':        return corsResponse(deleteRow(SHEETS.Users, 'UserID', body.id));
      case 'loginUser':         return corsResponse(loginUser(body.email, body.password));

      default: return corsResponse({ error: 'Unknown action: ' + action });
    }
  } catch(err) {
    return corsResponse({ error: err.message });
  }
}

// ─── Sheet Helpers ────────────────────────────────────────────

function getSheet(name) {
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  let   sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  return sheet;
}

function readSheet(name) {
  const sheet  = getSheet(name);
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0];
  return values.slice(1).map(row => {
    const obj = {};
    headers.forEach((h, i) => { obj[h] = row[i] !== undefined ? String(row[i]) : ''; });
    return obj;
  });
}

function getHeaders(name) {
  const sheet  = getSheet(name);
  const values = sheet.getDataRange().getValues();
  return values.length > 0 ? values[0] : [];
}

function ensureHeaders(name, headers) {
  const sheet  = getSheet(name);
  const values = sheet.getDataRange().getValues();
  if (values.length === 0 || values[0].length === 0) {
    sheet.appendRow(headers);
  }
  return sheet;
}

function appendRow(name, data) {
  const sheet   = getSheet(name);
  const values  = sheet.getDataRange().getValues();
  const headers = values.length > 0 ? values[0] : Object.keys(data);
  if (values.length === 0) sheet.appendRow(headers);
  const row = headers.map(h => data[h] !== undefined ? data[h] : '');
  sheet.appendRow(row);
  return { success: true, message: 'Record added' };
}

function updateRow(sheetName, idField, data) {
  const sheet   = getSheet(sheetName);
  const values  = sheet.getDataRange().getValues();
  if (values.length < 2) return { error: 'Sheet empty' };
  const headers = values[0];
  const idIdx   = headers.indexOf(idField);
  if (idIdx < 0) return { error: `Field ${idField} not found` };

  for (let i = 1; i < values.length; i++) {
    if (String(values[i][idIdx]) === String(data[idField])) {
      const newRow = headers.map(h => data[h] !== undefined ? data[h] : values[i][headers.indexOf(h)]);
      sheet.getRange(i + 1, 1, 1, headers.length).setValues([newRow]);
      return { success: true, message: 'Record updated' };
    }
  }
  return { error: 'Record not found' };
}

function deleteRow(sheetName, idField, id) {
  const sheet   = getSheet(sheetName);
  const values  = sheet.getDataRange().getValues();
  if (values.length < 2) return { error: 'Sheet empty' };
  const headers = values[0];
  const idIdx   = headers.indexOf(idField);

  for (let i = 1; i < values.length; i++) {
    if (String(values[i][idIdx]) === String(id)) {
      sheet.deleteRow(i + 1);
      return { success: true, message: 'Record deleted' };
    }
  }
  return { error: 'Record not found' };
}

function findRow(sheetName, idField, id) {
  const rows = readSheet(sheetName);
  return rows.find(r => String(r[idField]) === String(id));
}

// ─── Business Logic ──────────────────────────────────────────

function addPurchaseOrder(data) {
  appendRow(SHEETS.PurchaseOrders, {
    PONumber: data.PONumber, Vendor: data.Vendor, Date: data.Date,
    ExpectedDelivery: data.ExpectedDelivery, Status: data.Status || 'Pending',
    TotalAmount: data.TotalAmount, Notes: data.Notes || '',
  });
  // Save items
  if (data.Items && data.Items.length > 0) {
    data.Items.forEach(item => {
      appendRow(SHEETS.POItems, { PONumber: data.PONumber, SKU: item.SKU, Product: item.Product, Quantity: item.Quantity, UnitPrice: item.UnitPrice });
    });
  }
  return { success: true };
}

function addInbound(data) {
  appendRow(SHEETS.Inbound, {
    InboundID: data.InboundID, ItemType: data.ItemType || 'Product',
    PONumber: data.PONumber || '', Vendor: data.Vendor,
    ReceivedDate: data.ReceivedDate, ReceivedBy: data.ReceivedBy,
    Status: data.Status || 'Pending', Notes: data.Notes || '',
    ItemsJSON: JSON.stringify(data.Items || []),
  });
  return { success: true };
}

function approveInbound(data) {
  // Update inbound status
  updateRow(SHEETS.Inbound, 'InboundID', { ...data, Status: 'Approved' });

  // Parse items and update stock
  let items = data.Items || [];
  if (!items.length && data.ItemsJSON) {
    try { items = JSON.parse(data.ItemsJSON); } catch(e) {}
  }

  const isRaw = data.ItemType === 'Raw Material';
  const targetSheet = isRaw ? SHEETS.RawMaterials : SHEETS.Products;
  const stockField = isRaw ? 'AvailableQuantity' : 'CurrentStock';

  items.forEach(item => {
    const qty = Number(item.QuantityAccepted || item.QuantityReceived || 0);
    if (!item.SKU || qty <= 0) return;
    
    // Update stock
    const sheet   = getSheet(targetSheet);
    const values  = sheet.getDataRange().getValues();
    const headers = values[0];
    const skuIdx  = headers.indexOf('SKU');
    const stkIdx  = headers.indexOf(stockField);
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][skuIdx]) === String(item.SKU)) {
        const cur = Number(values[i][stkIdx]) || 0;
        sheet.getRange(i + 1, stkIdx + 1).setValue(cur + qty);
        break;
      }
    }
    
    // Log movement
    appendRow(SHEETS.StockMovements, {
      MovementID: 'MOV-' + Date.now() + '-' + Math.random().toString(36).substr(2,4),
      Date: new Date().toISOString(),
      SKU: item.SKU,
      Action: 'Stock Received',
      Quantity: qty,
      User: data.ReceivedBy || 'System',
      Remarks: 'GRN: ' + data.InboundID + (isRaw ? ' (Raw Material)' : ''),
    });
  });
  return { success: true };
}

function addOutbound(data) {
  appendRow(SHEETS.Outbound, {
    OutboundID: data.OutboundID, ItemType: data.ItemType || 'Product',
    CustomerName: data.CustomerName,
    CustomerContact: data.CustomerContact || '', DispatchDate: data.DispatchDate,
    DispatchStatus: data.DispatchStatus || 'Draft',
    TotalAmount: data.TotalAmount || 0, TrackingNumber: data.TrackingNumber || '',
    Notes: data.Notes || '', ItemsJSON: JSON.stringify(data.Items || []),
  });
  return { success: true };
}

function dispatchOutbound(data) {
  updateRow(SHEETS.Outbound, 'OutboundID', { ...data, DispatchStatus: 'Dispatched' });

  let items = data.Items || [];
  if (!items.length && data.ItemsJSON) {
    try { items = JSON.parse(data.ItemsJSON); } catch(e) {}
  }

  const isRaw = data.ItemType === 'Raw Material';
  const targetSheet = isRaw ? SHEETS.RawMaterials : SHEETS.Products;
  const stockField = isRaw ? 'AvailableQuantity' : 'CurrentStock';

  items.forEach(item => {
    const qty = Number(item.Quantity || 0);
    if (!item.SKU || qty <= 0) return;
    
    const sheet   = getSheet(targetSheet);
    const values  = sheet.getDataRange().getValues();
    const headers = values[0];
    const skuIdx  = headers.indexOf('SKU');
    const stkIdx  = headers.indexOf(stockField);
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][skuIdx]) === String(item.SKU)) {
        const cur = Number(values[i][stkIdx]) || 0;
        sheet.getRange(i + 1, stkIdx + 1).setValue(Math.max(0, cur - qty));
        break;
      }
    }
    
    appendRow(SHEETS.StockMovements, {
      MovementID: 'MOV-' + Date.now() + '-' + Math.random().toString(36).substr(2,4),
      Date: new Date().toISOString(),
      SKU: item.SKU,
      Action: 'Stock Issued',
      Quantity: qty,
      User: 'System',
      Remarks: 'Outbound: ' + data.OutboundID + ' → ' + data.CustomerName + (isRaw ? ' (Raw Material)' : ''),
    });
  });
  return { success: true };
}

function addSalesOrder(data) {
  appendRow(SHEETS.SalesOrders, {
    SONumber: data.SONumber, CustomerName: data.CustomerName,
    CustomerContact: data.CustomerContact || '', CustomerEmail: data.CustomerEmail || '',
    Date: data.Date, ExpectedDelivery: data.ExpectedDelivery || '',
    Status: data.Status || 'Draft', TotalAmount: data.TotalAmount || 0,
    ItemsJSON: JSON.stringify(data.Items || []),
  });
  return { success: true };
}

function adjustStock(data) {
  const sheet   = getSheet(SHEETS.Products);
  const values  = sheet.getDataRange().getValues();
  const headers = values[0];
  const idIdx   = headers.indexOf('ProductID');
  const stkIdx  = headers.indexOf('CurrentStock');

  for (let i = 1; i < values.length; i++) {
    if (String(values[i][idIdx]) === String(data.ProductID)) {
      sheet.getRange(i + 1, stkIdx + 1).setValue(data.CurrentStock);
      return { success: true };
    }
  }
  return { error: 'Product not found' };
}

function loginUser(email, password) {
  const users = readSheet(SHEETS.Users);
  const user  = users.find(u =>
    u.Email && u.Email.toLowerCase() === (email || '').toLowerCase() &&
    u.Password === password &&
    u.Status !== 'Inactive'
  );
  if (!user) return { error: 'Invalid email or password' };
  return { user: { ...user, Password: undefined } };
}

function getDashboardStats() {
  const products = readSheet(SHEETS.Products);
  const vendors  = readSheet(SHEETS.Vendors);
  const pos      = readSheet(SHEETS.PurchaseOrders);
  const inbound  = readSheet(SHEETS.Inbound);
  const outbound = readSheet(SHEETS.Outbound);

  const today = new Date().toISOString().split('T')[0];
  return {
    totalProducts:     products.length,
    totalVendors:      vendors.length,
    pendingPOs:        pos.filter(p => p.Status === 'Pending').length,
    todayInbound:      inbound.filter(i => (i.ReceivedDate || '').startsWith(today)).length,
    todayOutbound:     outbound.filter(o => (o.DispatchDate || '').startsWith(today)).length,
    lowStockAlerts:    products.filter(p => Number(p.CurrentStock||0) <= Number(p.ReorderLevel||5)).length,
    inventoryValue:    products.reduce((s,p) => s + Number(p.CostPrice||0)*Number(p.CurrentStock||0), 0),
  };
}

// ─── Setup: Create all sheets with headers ────────────────────
function setupSheets() {
  const definitions = {
    Products:           ['ProductID','SKU','ProductName','Category','Brand','Unit','CostPrice','SellingPrice','ReorderLevel','CurrentStock','WarehouseLocation','Status','Description'],
    RawMaterials:       ['MaterialID','SKU','MaterialName','Vendor','Unit','CostPrice','AvailableQuantity','MinimumStockLevel','WarehouseLocation','Status'],
    Vendors:            ['VendorID','VendorName','ContactPerson','Mobile','Email','GST','Address','City','State','Pincode','ProductsSupplied','PaymentTerms','Status'],
    PurchaseOrders:     ['PONumber','Vendor','Date','ExpectedDelivery','Status','TotalAmount','Notes'],
    PurchaseOrderItems: ['PONumber','SKU','Product','Quantity','UnitPrice'],
    Inbound:            ['InboundID','ItemType','PONumber','Vendor','ReceivedDate','ReceivedBy','Status','Notes','ItemsJSON'],
    Outbound:           ['OutboundID','ItemType','CustomerName','CustomerContact','DispatchDate','DispatchStatus','TotalAmount','TrackingNumber','Notes','ItemsJSON'],
    SalesOrders:        ['SONumber','CustomerName','CustomerContact','CustomerEmail','Date','ExpectedDelivery','Status','TotalAmount','ItemsJSON'],
    StockMovements:     ['MovementID','Date','SKU','Action','Quantity','User','Remarks'],
    Users:              ['UserID','Name','Role','Email','Password','Status'],
  };

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.entries(definitions).forEach(([name, headers]) => {
    let sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
      sheet.appendRow(headers);
      // Style header row
      sheet.getRange(1, 1, 1, headers.length)
        .setBackground('#C8102E')
        .setFontColor('#FFFFFF')
        .setFontWeight('bold');
    }
  });

  // Add demo users if Users sheet is empty
  const usersSheet = ss.getSheetByName('Users');
  if (usersSheet.getLastRow() <= 1) {
    usersSheet.appendRow(['USR-001', 'Arun Kumar',  'Super Admin',          'admin@crazinos.com',    'Admin@123',    'Active']);
    usersSheet.appendRow(['USR-002', 'Priya Singh', 'Warehouse Manager',    'manager@crazinos.com',  'Manager@123',  'Active']);
    usersSheet.appendRow(['USR-003', 'Ravi Verma',  'Warehouse Operator',   'operator@crazinos.com', 'Operator@123', 'Active']);
  }

  return 'Setup complete! All sheets created.';
}
