// Google Apps Script Deployment Path
const GAS_PATH = '/macros/s/AKfycbyPMrrhYgthzOSBWIPQdWfRWaw13geocON0_cjgEMP-xk31R2IcBZ8B3NxHkUiFN8bLBA/exec';

/**
 * In development, requests go through the Vite proxy at /gas-api
 * which forwards to https://script.google.com — bypassing CORS.
 * In production (built), the full URL is used directly (GAS allows
 * cross-origin on deployed web apps when set to "Anyone").
 */
const GAS_BASE =
  import.meta.env.DEV
    ? `/gas-api${GAS_PATH}`
    : `https://script.google.com${GAS_PATH}`;

// ─── Core Request Functions ───────────────────────────────────

export async function apiGet(action, params = {}) {
  // Build query string manually so it works with both relative and absolute base URLs
  const qs = new URLSearchParams({ action, ...params }).toString();
  const url = `${GAS_BASE}?${qs}`;

  const res = await fetch(url, { method: 'GET' });
  if (!res.ok) throw new Error(`API Error: ${res.status}`);
  const text = await res.text();
  // GAS sometimes returns HTML on auth errors — detect and surface clearly
  if (text.trimStart().startsWith('<')) {
    throw new Error(`GAS returned HTML (not deployed or not accessible). Deploy Code.gs and redeploy the Web App.`);
  }
  const data = JSON.parse(text);
  if (data.error) throw new Error(data.error);
  return data;
}

export async function apiPost(action, payload = {}) {
  const res = await fetch(GAS_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ action, ...payload }),
  });
  if (!res.ok) throw new Error(`API Error: ${res.status}`);
  const text = await res.text();
  if (text.trimStart().startsWith('<')) {
    throw new Error(`GAS returned HTML — Web App not deployed. Please deploy Code.gs first.`);
  }
  const data = JSON.parse(text);
  if (data.error) throw new Error(data.error);
  return data;
}

// ─── Convenience Wrappers ─────────────────────────────────────

// Products
export const getProducts        = ()       => apiGet('getProducts');
export const addProduct         = (data)   => apiPost('addProduct', { data });
export const updateProduct      = (data)   => apiPost('updateProduct', { data });
export const deleteProduct      = (id)     => apiPost('deleteProduct', { id });

// Raw Materials
export const getRawMaterials    = ()       => apiGet('getRawMaterials');
export const addRawMaterial     = (data)   => apiPost('addRawMaterial', { data });
export const updateRawMaterial  = (data)   => apiPost('updateRawMaterial', { data });
export const deleteRawMaterial  = (id)     => apiPost('deleteRawMaterial', { id });

// Vendors
export const getVendors         = ()       => apiGet('getVendors');
export const addVendor          = (data)   => apiPost('addVendor', { data });
export const updateVendor       = (data)   => apiPost('updateVendor', { data });
export const deleteVendor       = (id)     => apiPost('deleteVendor', { id });

// Purchase Orders
export const getPurchaseOrders  = ()       => apiGet('getPurchaseOrders');
export const getPOItems         = (poNum)  => apiGet('getPOItems', { poNumber: poNum });
export const addPurchaseOrder   = (data)   => apiPost('addPurchaseOrder', { data });
export const updatePOStatus     = (data)   => apiPost('updatePOStatus', { data });
export const deletePurchaseOrder= (id)     => apiPost('deletePurchaseOrder', { id });

// Inbound
export const getInbound         = ()       => apiGet('getInbound');
export const addInbound         = (data)   => apiPost('addInbound', { data });
export const approveInbound     = (data)   => apiPost('approveInbound', { data });
export const deleteInbound      = (id)     => apiPost('deleteInbound', { id });

// Outbound
export const getOutbound        = ()       => apiGet('getOutbound');
export const addOutbound        = (data)   => apiPost('addOutbound', { data });
export const dispatchOutbound   = (data)   => apiPost('dispatchOutbound', { data });
export const deleteOutbound     = (id)     => apiPost('deleteOutbound', { id });

// Sales Orders
export const getSalesOrders     = ()       => apiGet('getSalesOrders');
export const addSalesOrder      = (data)   => apiPost('addSalesOrder', { data });
export const updateSOStatus     = (data)   => apiPost('updateSOStatus', { data });
export const deleteSalesOrder   = (id)     => apiPost('deleteSalesOrder', { id });

// Stock Movements
export const getStockMovements  = ()       => apiGet('getStockMovements');
export const addStockMovement   = (data)   => apiPost('addStockMovement', { data });

// Users
export const getUsers           = ()       => apiGet('getUsers');
export const addUser            = (data)   => apiPost('addUser', { data });
export const updateUser         = (data)   => apiPost('updateUser', { data });
export const deleteUser         = (id)     => apiPost('deleteUser', { id });
export const loginUser          = (email, password) => apiPost('loginUser', { email, password });

// Inventory
export const adjustStock        = (data)   => apiPost('adjustStock', { data });

// Dashboard
export const getDashboardStats  = ()       => apiGet('getDashboardStats');
