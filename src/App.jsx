import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { AppProvider } from '@/contexts/AppContext';
import Layout from '@/components/layout/Layout';

// Pages
import Login           from '@/pages/Login';
import Dashboard       from '@/pages/Dashboard';
import Products        from '@/pages/Products';
import SKUManagement   from '@/pages/SKUManagement';
import RawMaterials    from '@/pages/RawMaterials';
import Vendors         from '@/pages/Vendors';
import PurchaseOrders  from '@/pages/PurchaseOrders';
import Inbound         from '@/pages/Inbound';
import Outbound        from '@/pages/Outbound';
import SalesOrders     from '@/pages/SalesOrders';
import Inventory       from '@/pages/Inventory';
import Warehouse       from '@/pages/Warehouse';
import StockMovements  from '@/pages/StockMovements';
import Reports         from '@/pages/Reports';
import Notifications   from '@/pages/Notifications';
import Settings        from '@/pages/Settings';

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />

      <Route path="/"               element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/products"       element={<ProtectedRoute><Products /></ProtectedRoute>} />
      <Route path="/sku"            element={<ProtectedRoute><SKUManagement /></ProtectedRoute>} />
      <Route path="/raw-materials"  element={<ProtectedRoute><RawMaterials /></ProtectedRoute>} />
      <Route path="/vendors"        element={<ProtectedRoute><Vendors /></ProtectedRoute>} />
      <Route path="/purchase-orders"element={<ProtectedRoute><PurchaseOrders /></ProtectedRoute>} />
      <Route path="/inbound"        element={<ProtectedRoute><Inbound /></ProtectedRoute>} />
      <Route path="/outbound"       element={<ProtectedRoute><Outbound /></ProtectedRoute>} />
      <Route path="/sales-orders"   element={<ProtectedRoute><SalesOrders /></ProtectedRoute>} />
      <Route path="/inventory"      element={<ProtectedRoute><Inventory /></ProtectedRoute>} />
      <Route path="/warehouse"      element={<ProtectedRoute><Warehouse /></ProtectedRoute>} />
      <Route path="/stock-movements"element={<ProtectedRoute><StockMovements /></ProtectedRoute>} />
      <Route path="/reports"        element={<ProtectedRoute><Reports /></ProtectedRoute>} />
      <Route path="/notifications"  element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
      <Route path="/settings"       element={<ProtectedRoute><Settings /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <AppRoutes />
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
