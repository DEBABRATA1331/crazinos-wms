import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import {
  Menu, Sun, Moon, Bell, Search, LogOut, User,
  ChevronDown, Settings, RefreshCw,
} from 'lucide-react';

const BREADCRUMBS = {
  '/':               ['Dashboard'],
  '/products':       ['Products'],
  '/sku':            ['SKU Management'],
  '/raw-materials':  ['Raw Materials'],
  '/vendors':        ['Vendors'],
  '/purchase-orders':['Purchase Orders'],
  '/inbound':        ['Inbound (GRN)'],
  '/outbound':       ['Outbound'],
  '/sales-orders':   ['Sales Orders'],
  '/inventory':      ['Inventory'],
  '/warehouse':      ['Warehouse Locations'],
  '/stock-movements':['Stock Movements'],
  '/reports':        ['Reports'],
  '/notifications':  ['Notifications'],
  '/settings':       ['Settings'],
};

export default function Header() {
  const { darkMode, setDarkMode, setMobileSidebar, kpis, refresh } = useApp();
  const { user, logout } = useAuth();
  const location  = useLocation();
  const navigate  = useNavigate();
  const [showUser, setShowUser]     = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  const breadcrumb = BREADCRUMBS[location.pathname] || [];
  const notifCount = (kpis.lowStockAlerts || 0) + (kpis.pendingPOs || 0);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refresh('all');
    setTimeout(() => setRefreshing(false), 800);
  };

  return (
    <header className="app-header">
      {/* Mobile menu btn */}
      <button
        onClick={() => setMobileSidebar(true)}
        className="btn btn-ghost btn-icon lg:hidden"
      >
        <Menu size={20} />
      </button>

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <span className="text-xs text-gray-400 hidden sm:block">CRAZiNOS WMS</span>
        {breadcrumb.map((item, i) => (
          <React.Fragment key={i}>
            <span className="text-gray-300 hidden sm:block">/</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200 text-sm truncate">{item}</span>
          </React.Fragment>
        ))}
      </div>

      {/* Global search */}
      <div className="hidden md:flex items-center gap-2 bg-gray-100 dark:bg-gray-800 rounded-lg px-3 py-2 w-56">
        <Search size={15} className="text-gray-400 flex-shrink-0" />
        <input
          value={globalSearch}
          onChange={e => setGlobalSearch(e.target.value)}
          placeholder="Search SKU, Product…"
          className="bg-transparent text-sm outline-none w-full text-gray-700 dark:text-gray-300 placeholder:text-gray-400"
        />
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1">
        {/* Refresh */}
        <button
          onClick={handleRefresh}
          className="btn btn-ghost btn-icon"
          title="Refresh data"
        >
          <RefreshCw size={17} className={refreshing ? 'animate-spin text-brand-red' : 'text-gray-500'} />
        </button>

        {/* Dark mode */}
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="btn btn-ghost btn-icon"
          title="Toggle dark mode"
        >
          {darkMode
            ? <Sun size={17} className="text-brand-gold" />
            : <Moon size={17} className="text-gray-500" />
          }
        </button>

        {/* Notifications */}
        <button
          onClick={() => navigate('/notifications')}
          className="btn btn-ghost btn-icon relative"
          title="Notifications"
        >
          <Bell size={17} className="text-gray-500" />
          {notifCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-brand-red text-white text-xs rounded-full flex items-center justify-center font-bold">
              {notifCount > 9 ? '9+' : notifCount}
            </span>
          )}
        </button>

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => setShowUser(!showUser)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-red to-brand-gold flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {user?.name?.[0] || 'A'}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 leading-tight">{user?.name}</p>
              <p className="text-xs text-gray-400 leading-tight">{user?.role}</p>
            </div>
            <ChevronDown size={13} className="text-gray-400 hidden sm:block" />
          </button>

          {showUser && (
            <div className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-gray-800 rounded-xl shadow-glass border border-gray-100 dark:border-gray-700 z-50 animate-fade-in overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                <p className="font-semibold text-sm text-gray-800 dark:text-gray-200">{user?.name}</p>
                <p className="text-xs text-gray-500">{user?.email}</p>
                <span className="badge badge-danger mt-1">{user?.role}</span>
              </div>
              <div className="p-1">
                <button
                  onClick={() => { navigate('/settings'); setShowUser(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <Settings size={15} /> Settings
                </button>
                <button
                  onClick={() => { logout(); setShowUser(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                >
                  <LogOut size={15} /> Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
