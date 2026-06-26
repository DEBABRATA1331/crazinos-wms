import React, { useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import Sidebar from './Sidebar';
import Header from './Header';
import ToastContainer from '@/components/shared/ToastContainer';
import { CheckCircle, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export default function Layout({ children }) {
  const { sidebarCollapsed, toasts, removeToast, refresh } = useApp();
  const { user } = useAuth();

  // Load all data once on mount
  useEffect(() => {
    if (user) refresh('all');
  }, [user]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-surface-dark">
      <Sidebar />

      <div className={`main-content ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <Header />
        <main className="p-6 flex-1">
          <div className="animate-fade-in">
            {children}
          </div>
        </main>
      </div>

      {/* Toast container */}
      <div className="toast-container">
        {toasts.map(t => (
          <ToastItem key={t.id} toast={t} onClose={() => removeToast(t.id)} />
        ))}
      </div>
    </div>
  );
}

function ToastItem({ toast, onClose }) {
  const icons = {
    success: <CheckCircle size={18} className="text-green-500 flex-shrink-0" />,
    error:   <AlertCircle size={18} className="text-red-500 flex-shrink-0" />,
    warning: <AlertTriangle size={18} className="text-yellow-500 flex-shrink-0" />,
    info:    <Info size={18} className="text-blue-500 flex-shrink-0" />,
  };

  return (
    <div className={`toast toast-${toast.type}`}>
      {icons[toast.type]}
      <p className="text-sm text-gray-800 dark:text-gray-200 flex-1">{toast.message}</p>
      <button onClick={onClose} className="text-gray-400 hover:text-gray-600 flex-shrink-0">
        <X size={14} />
      </button>
    </div>
  );
}
