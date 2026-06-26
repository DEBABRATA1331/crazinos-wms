import React, { useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  Package, QrCode, Boxes, Truck, DollarSign, PackageCheck,
  PackageOpen, AlertTriangle, ClipboardList, ShoppingCart,
  TrendingUp, TrendingDown, Activity,
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area,
} from 'recharts';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { CHART_COLORS, CHART_PALETTE } from '@/lib/constants';

// ─── KPI Card ────────────────────────────────────────────────
function KPICard({ title, value, icon: Icon, color, trend, trendLabel, onClick, alert }) {
  return (
    <div
      className={`kpi-card cursor-pointer ${alert ? 'ring-2 ring-red-300 dark:ring-red-900' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={20} className="text-white" />
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-semibold ${trend >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {trend >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <p className="text-2xl font-black font-heading text-gray-900 dark:text-white">{value}</p>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 font-medium">{title}</p>
      {trendLabel && <p className="text-xs text-gray-400 mt-1">{trendLabel}</p>}
      {alert && (
        <div className="mt-2 flex items-center gap-1 text-xs text-red-500 font-semibold">
          <AlertTriangle size={11} /> Needs attention
        </div>
      )}
    </div>
  );
}

// ─── Monthly chart data (from movements) ─────────────────────
function buildMonthlyData(inbound, outbound) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const now = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const m = d.getMonth();
    const y = d.getFullYear();
    const filterMonth = (arr) => arr.filter(r => {
      const rd = new Date(r.Date || r.ReceivedDate || '');
      return rd.getMonth() === m && rd.getFullYear() === y;
    }).length;
    return {
      month: months[m],
      Inbound: filterMonth(inbound),
      Outbound: filterMonth(outbound),
    };
  });
}

// ─── Category distribution ────────────────────────────────────
function buildCategoryData(products) {
  const groups = {};
  products.forEach(p => {
    const cat = p.Category || 'Other';
    groups[cat] = (groups[cat] || 0) + 1;
  });
  return Object.entries(groups).map(([name, value]) => ({ name, value }));
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-3 shadow-glass border border-gray-100 dark:border-gray-700 text-sm">
      {label && <p className="font-semibold text-gray-700 dark:text-gray-300 mb-1">{label}</p>}
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-gray-600 dark:text-gray-400">{p.name}:</span>
          <span className="font-semibold text-gray-800 dark:text-gray-200">{p.value}</span>
        </div>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const { kpis, products, inbound, outbound, loading } = useApp();
  const { user } = useAuth();
  const navigate = useNavigate();

  const monthlyData  = useMemo(() => buildMonthlyData(inbound, outbound), [inbound, outbound]);
  const categoryData = useMemo(() => buildCategoryData(products), [products]);

  // Value trend (simulate from products)
  const valueTrend = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    return months.map((m, i) => ({
      month: m,
      value: Math.round((kpis.inventoryValue || 50000) * (0.7 + i * 0.06)),
    }));
  }, [kpis.inventoryValue]);

  const kpiCards = [
    { title: 'Total Products',        value: formatNumber(kpis.totalProducts),    icon: Package,        color: 'bg-brand-red',   path: '/products'        },
    { title: 'Total SKUs',            value: formatNumber(kpis.totalSKUs),        icon: QrCode,         color: 'bg-blue-500',    path: '/sku'             },
    { title: 'Raw Materials',         value: formatNumber(kpis.totalRawMaterials),icon: Boxes,          color: 'bg-purple-500',  path: '/raw-materials'   },
    { title: 'Vendors',               value: formatNumber(kpis.totalVendors),     icon: Truck,          color: 'bg-teal-500',    path: '/vendors'         },
    { title: 'Inventory Value',       value: formatCurrency(kpis.inventoryValue), icon: DollarSign,     color: 'bg-brand-gold-dark',  path: '/inventory'   },
    { title: "Today's Inbound",       value: formatNumber(kpis.todayInbound),     icon: PackageCheck,   color: 'bg-green-500',   path: '/inbound'         },
    { title: "Today's Outbound",      value: formatNumber(kpis.todayOutbound),    icon: PackageOpen,    color: 'bg-orange-500',  path: '/outbound'        },
    { title: 'Low Stock Alerts',      value: formatNumber(kpis.lowStockAlerts),   icon: AlertTriangle,  color: 'bg-red-500',     path: '/inventory',      alert: kpis.lowStockAlerts > 0 },
    { title: 'Pending POs',           value: formatNumber(kpis.pendingPOs),       icon: ClipboardList,  color: 'bg-indigo-500',  path: '/purchase-orders', alert: kpis.pendingPOs > 0 },
    { title: 'Pending Dispatch',      value: formatNumber(kpis.pendingDispatch),  icon: ShoppingCart,   color: 'bg-pink-500',    path: '/outbound',       alert: kpis.pendingDispatch > 0 },
  ];

  return (
    <div>
      {/* Page header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            Welcome back, <span className="text-brand-red font-semibold">{user?.name}</span> — here's your warehouse overview
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-100 dark:bg-green-900/30 rounded-full">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs font-semibold text-green-600 dark:text-green-400">Live</span>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        {kpiCards.map(card => (
          <KPICard
            key={card.title}
            {...card}
            onClick={() => navigate(card.path)}
          />
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Inbound vs Outbound */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="font-semibold text-gray-800 dark:text-white">Monthly Inbound vs Outbound</h3>
              <p className="text-xs text-gray-500 mt-0.5">Last 6 months activity</p>
            </div>
            <Activity size={18} className="text-gray-400" />
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={monthlyData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0F1F5" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Inbound"  fill={CHART_COLORS.success}  radius={[4,4,0,0]} />
                <Bar dataKey="Outbound" fill={CHART_COLORS.primary}   radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Inventory Value Trend */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="font-semibold text-gray-800 dark:text-white">Inventory Value Trend</h3>
              <p className="text-xs text-gray-500 mt-0.5">6-month value progression</p>
            </div>
            <TrendingUp size={18} className="text-green-400" />
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={valueTrend}>
                <defs>
                  <linearGradient id="valueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={CHART_COLORS.secondary} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={CHART_COLORS.secondary} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0F1F5" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} formatter={v => formatCurrency(v)} />
                <Area type="monotone" dataKey="value" stroke={CHART_COLORS.secondary} fill="url(#valueGrad)" strokeWidth={2.5} name="Value" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Distribution */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="font-semibold text-gray-800 dark:text-white">Product Category Distribution</h3>
              <p className="text-xs text-gray-500 mt-0.5">By product count</p>
            </div>
          </div>
          <div className="card-body">
            {categoryData.length === 0 ? (
              <div className="h-[260px] flex items-center justify-center text-gray-400 text-sm">No products yet</div>
            ) : (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="60%" height={220}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {categoryData.map((_, i) => (
                        <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => [v, 'Products']} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-2">
                  {categoryData.slice(0, 6).map((d, i) => (
                    <div key={d.name} className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: CHART_PALETTE[i % CHART_PALETTE.length] }} />
                      <span className="text-xs text-gray-600 dark:text-gray-400 flex-1 truncate">{d.name}</span>
                      <span className="text-xs font-bold text-gray-800 dark:text-gray-200">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Stock Movement Analytics */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="font-semibold text-gray-800 dark:text-white">Stock Movement Analytics</h3>
              <p className="text-xs text-gray-500 mt-0.5">Cumulative trend</p>
            </div>
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0F1F5" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="Inbound"  stroke={CHART_COLORS.success}  strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="Outbound" stroke={CHART_COLORS.primary}   strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Low stock alerts */}
      {kpis.lowStockAlerts > 0 && (
        <div className="mt-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle size={18} className="text-red-500" />
              <h4 className="font-semibold text-red-700 dark:text-red-400">Low Stock Alert</h4>
            </div>
            <button onClick={() => navigate('/inventory')} className="btn btn-sm btn-outline text-red-600 border-red-600 hover:bg-red-50">
              View All
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {products
              .filter(p => (+p.CurrentStock || 0) <= (+p.ReorderLevel || 5))
              .slice(0, 4)
              .map(p => (
                <div key={p.ProductID} className="bg-white dark:bg-red-950/30 rounded-lg p-3 border border-red-100 dark:border-red-900">
                  <p className="font-semibold text-sm text-gray-800 dark:text-white truncate">{p.ProductName}</p>
                  <p className="text-xs text-gray-500">{p.SKU}</p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-lg font-black text-red-500">{p.CurrentStock}</span>
                    <span className="text-xs text-gray-400">/ {p.ReorderLevel} min</span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
