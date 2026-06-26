import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import {
  getProducts, getRawMaterials, getVendors, getPurchaseOrders,
  getInbound, getOutbound, getSalesOrders, getStockMovements, getUsers,
} from '@/lib/api';

const AppContext = createContext(null);

// ─── Toast ────────────────────────────────────────────────────
let toastId = 0;

export function AppProvider({ children }) {
  const [darkMode, setDarkMode]     = useState(() => localStorage.getItem('crazinos_dark') === 'true');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebar, setMobileSidebar]       = useState(false);
  const [toasts, setToasts]         = useState([]);

  // Data stores
  const [products,       setProducts]       = useState([]);
  const [rawMaterials,   setRawMaterials]   = useState([]);
  const [vendors,        setVendors]        = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [inbound,        setInbound]        = useState([]);
  const [outbound,       setOutbound]       = useState([]);
  const [salesOrders,    setSalesOrders]    = useState([]);
  const [stockMovements, setStockMovements] = useState([]);
  const [users,          setUsers]          = useState([]);

  // Loading states per resource
  const [loading, setLoading]   = useState({});
  const [dataLoaded, setDataLoaded] = useState({});

  // Apply dark mode to <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('crazinos_dark', darkMode);
  }, [darkMode]);

  // ─── Toast ────────────────────────────────────────────────
  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = ++toastId;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const toast = {
    success: (msg) => addToast(msg, 'success'),
    error:   (msg) => addToast(msg, 'error'),
    warning: (msg) => addToast(msg, 'warning'),
    info:    (msg) => addToast(msg, 'info'),
  };

  // ─── Fetch helpers ────────────────────────────────────────
  const fetchResource = useCallback(async (key, fetcher, setter) => {
    setLoading(prev => ({ ...prev, [key]: true }));
    try {
      const res  = await fetcher();
      const data = res.data || res || [];
      setter(Array.isArray(data) ? data : []);
      setDataLoaded(prev => ({ ...prev, [key]: true }));
    } catch (err) {
      const isCORSorNetwork = err.message === 'Failed to fetch'
        || err.message?.includes('NetworkError')
        || err.message?.includes('CORS');

      if (isCORSorNetwork) {
        // Show once per session per resource, not every refresh cycle
        console.warn(`[${key}] Network/CORS error — GAS not yet deployed or reachable`, err.message);
        setDataLoaded(prev => {
          if (!prev[`${key}_errShown`]) {
            // We schedule toast outside setter to avoid React batching issues
            setTimeout(() => {
              addToast(
                `⚠️ Could not load ${key} — GAS API unreachable (CORS). Running in offline mode.`,
                'warning',
                8000
              );
            }, 0);
          }
          return { ...prev, [`${key}_errShown`]: true };
        });
      } else {
        console.warn(`Failed to load ${key}:`, err.message);
      }
      // Keep existing data; don't crash
    } finally {
      setLoading(prev => ({ ...prev, [key]: false }));
    }
  }, [addToast]);


  const refresh = useCallback((resource) => {
    switch (resource) {
      case 'products':       return fetchResource('products',       getProducts,       setProducts);
      case 'rawMaterials':   return fetchResource('rawMaterials',   getRawMaterials,   setRawMaterials);
      case 'vendors':        return fetchResource('vendors',        getVendors,        setVendors);
      case 'purchaseOrders': return fetchResource('purchaseOrders', getPurchaseOrders, setPurchaseOrders);
      case 'inbound':        return fetchResource('inbound',        getInbound,        setInbound);
      case 'outbound':       return fetchResource('outbound',       getOutbound,       setOutbound);
      case 'salesOrders':    return fetchResource('salesOrders',    getSalesOrders,    setSalesOrders);
      case 'stockMovements': return fetchResource('stockMovements', getStockMovements, setStockMovements);
      case 'users':          return fetchResource('users',          getUsers,          setUsers);
      case 'all':
        return Promise.all([
          fetchResource('products',       getProducts,       setProducts),
          fetchResource('rawMaterials',   getRawMaterials,   setRawMaterials),
          fetchResource('vendors',        getVendors,        setVendors),
          fetchResource('purchaseOrders', getPurchaseOrders, setPurchaseOrders),
          fetchResource('inbound',        getInbound,        setInbound),
          fetchResource('outbound',       getOutbound,       setOutbound),
          fetchResource('salesOrders',    getSalesOrders,    setSalesOrders),
          fetchResource('stockMovements', getStockMovements, setStockMovements),
          fetchResource('users',          getUsers,          setUsers),
        ]);
      default: break;
    }
  }, [fetchResource]);

  // ─── Dashboard KPIs (computed) ────────────────────────────
  const kpis = {
    totalProducts:   products.length,
    totalSKUs:       products.filter(p => p.SKU).length,
    totalRawMaterials: rawMaterials.length,
    totalVendors:    vendors.length,
    inventoryValue:  products.reduce((s, p) => s + ((+p.CostPrice || 0) * (+p.CurrentStock || 0)), 0),
    todayInbound:    inbound.filter(i => i.Date?.startsWith(new Date().toISOString().split('T')[0])).length,
    todayOutbound:   outbound.filter(o => o.Date?.startsWith(new Date().toISOString().split('T')[0])).length,
    lowStockAlerts:  products.filter(p => (+p.CurrentStock || 0) <= (+p.ReorderLevel || 5)).length,
    pendingPOs:      purchaseOrders.filter(p => p.Status === 'Pending').length,
    pendingDispatch: outbound.filter(o => ['Draft', 'Picking', 'Packing'].includes(o.Status)).length,
  };

  return (
    <AppContext.Provider value={{
      // Theme
      darkMode, setDarkMode,
      sidebarCollapsed, setSidebarCollapsed,
      mobileSidebar, setMobileSidebar,
      // Toast
      toasts, toast, removeToast,
      // Data
      products, setProducts,
      rawMaterials, setRawMaterials,
      vendors, setVendors,
      purchaseOrders, setPurchaseOrders,
      inbound, setInbound,
      outbound, setOutbound,
      salesOrders, setSalesOrders,
      stockMovements, setStockMovements,
      users, setUsers,
      // State
      loading, dataLoaded,
      // Actions
      refresh, kpis,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
