import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { NAV_GROUPS } from '@/lib/constants';
import * as Icons from 'lucide-react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

function NavIcon({ name }) {
  const Icon = Icons[name] || Icons.Circle;
  return <Icon className="nav-icon" size={18} />;
}

export default function Sidebar() {
  const { sidebarCollapsed, setSidebarCollapsed, mobileSidebar, setMobileSidebar, kpis } = useApp();
  const { can, user } = useAuth();
  const location = useLocation();

  const notifCount = (kpis.lowStockAlerts || 0) + (kpis.pendingPOs || 0);

  return (
    <>
      {/* Mobile overlay */}
      {mobileSidebar && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setMobileSidebar(false)}
        />
      )}

      <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${mobileSidebar ? 'mobile-open' : ''}`}>
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-brand-red to-brand-red-dark flex items-center justify-center shadow-brand">
            <span className="text-white font-black text-lg font-heading">C</span>
          </div>
          <div className="sidebar-logo-text">CRAZiNOS</div>
          <button
            onClick={() => setMobileSidebar(false)}
            className="ml-auto lg:hidden text-white/50 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* Collapse toggle (desktop) */}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="hidden lg:flex absolute -right-3 top-16 w-6 h-6 bg-brand-red rounded-full items-center justify-center text-white shadow-brand z-10 hover:bg-brand-red-dark transition-colors"
        >
          {sidebarCollapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
        </button>

        {/* User mini */}
        {!sidebarCollapsed && user && (
          <div className="px-4 py-3 mx-3 mt-2 rounded-xl bg-white/5 border border-white/8">
            <p className="text-white/90 text-sm font-semibold truncate">{user.name}</p>
            <p className="text-brand-gold text-xs truncate">{user.role}</p>
          </div>
        )}

        {/* Nav */}
        <nav className="sidebar-nav">
          {NAV_GROUPS.map(group => {
            const visibleItems = group.items.filter(item =>
              !item.permission || can(item.permission)
            );
            if (!visibleItems.length) return null;

            return (
              <div key={group.label}>
                <div className="sidebar-group-label">{group.label}</div>
                {visibleItems.map(item => {
                  const isActive = item.path === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(item.path);

                  const badgeCount = item.id === 'notifications' ? notifCount : 0;

                  return (
                    <NavLink
                      key={item.id}
                      to={item.path}
                      className={`nav-item ${isActive ? 'active' : ''}`}
                      onClick={() => setMobileSidebar(false)}
                      title={sidebarCollapsed ? item.label : undefined}
                    >
                      <NavIcon name={item.icon} />
                      <span className="nav-label">{item.label}</span>
                      {badgeCount > 0 && (
                        <span className="nav-badge">{badgeCount > 99 ? '99+' : badgeCount}</span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Version */}
        {!sidebarCollapsed && (
          <div className="px-5 py-4 border-t border-white/5 flex-shrink-0">
            <p className="text-xs text-white/20">CRAZiNOS WMS v1.0</p>
            <p className="text-xs text-white/10">STEM Products Division</p>
          </div>
        )}
      </aside>
    </>
  );
}
