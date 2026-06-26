import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import DataTable from '@/components/shared/DataTable';
import { formatDateTime } from '@/lib/utils';
import { MOVEMENT_ACTIONS } from '@/lib/constants';
import { ArrowLeftRight, ArrowUp, ArrowDown, RefreshCw, PlusCircle, MinusCircle, AlertTriangle } from 'lucide-react';

const ACTION_ICONS = {
  'Product Added':     <PlusCircle size={14} className="text-blue-500" />,
  'Stock Received':    <ArrowDown size={14} className="text-green-500" />,
  'Stock Issued':      <ArrowUp size={14} className="text-orange-500" />,
  'Stock Adjusted':    <RefreshCw size={14} className="text-purple-500" />,
  'Stock Damaged':     <AlertTriangle size={14} className="text-red-500" />,
  'Stock Transferred': <ArrowLeftRight size={14} className="text-teal-500" />,
  'Return Received':   <ArrowDown size={14} className="text-indigo-500" />,
};

export default function StockMovements() {
  const { stockMovements, loading } = useApp();
  const [actionFilter, setActionFilter] = useState('');
  const [dateFrom, setDateFrom]         = useState('');
  const [dateTo, setDateTo]             = useState('');

  const filtered = stockMovements.filter(m => {
    if (actionFilter && m.Action !== actionFilter) return false;
    if (dateFrom && m.Date < dateFrom) return false;
    if (dateTo && m.Date > dateTo + 'T23:59') return false;
    return true;
  });

  const columns = [
    { key: 'Date',     label: 'Date/Time', render: v => (
      <span className="text-xs text-gray-600 dark:text-gray-400">{formatDateTime(v)}</span>
    )},
    { key: 'MovementID', label: 'ID', render: v => <span className="font-mono text-xs">{v}</span> },
    { key: 'SKU',      label: 'SKU', render: v => <span className="font-mono text-xs font-semibold text-brand-red">{v}</span> },
    { key: 'Action',   label: 'Action', render: v => (
      <div className="flex items-center gap-1.5">
        {ACTION_ICONS[v] || <ArrowLeftRight size={14} className="text-gray-400" />}
        <span className="font-medium text-sm">{v}</span>
      </div>
    )},
    { key: 'Quantity', label: 'Qty', render: (v, row) => (
      <span className={`font-bold ${
        ['Stock Received', 'Product Added', 'Return Received'].includes(row.Action) ? 'text-green-500' : 'text-red-500'
      }`}>
        {['Stock Received', 'Product Added', 'Return Received'].includes(row.Action) ? '+' : '-'}{Math.abs(+v || 0)}
      </span>
    )},
    { key: 'User',     label: 'User' },
    { key: 'Remarks',  label: 'Remarks', render: v => <span className="text-xs text-gray-500">{v || '—'}</span> },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Stock Movement Log</h1>
          <p className="page-subtitle">Complete audit trail — {stockMovements.length} records</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
        <div>
          <label className="form-label">Action Type</label>
          <select className="form-select w-44" value={actionFilter} onChange={e => setActionFilter(e.target.value)}>
            <option value="">All Actions</option>
            {MOVEMENT_ACTIONS.map(a => <option key={a}>{a}</option>)}
          </select>
        </div>
        <div>
          <label className="form-label">From Date</label>
          <input type="date" className="form-input" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
        </div>
        <div>
          <label className="form-label">To Date</label>
          <input type="date" className="form-input" value={dateTo} onChange={e => setDateTo(e.target.value)} />
        </div>
        <div className="flex items-end">
          <button onClick={() => { setActionFilter(''); setDateFrom(''); setDateTo(''); }} className="btn btn-ghost">Clear</button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
        {[
          { label: 'Stock Received', color: 'text-green-500',  count: filtered.filter(m => m.Action === 'Stock Received').length },
          { label: 'Stock Issued',   color: 'text-orange-500', count: filtered.filter(m => m.Action === 'Stock Issued').length },
          { label: 'Adjustments',    color: 'text-purple-500', count: filtered.filter(m => m.Action === 'Stock Adjusted').length },
          { label: 'Damaged',        color: 'text-red-500',    count: filtered.filter(m => m.Action === 'Stock Damaged').length },
        ].map(s => (
          <div key={s.label} className="kpi-card">
            <p className={`text-2xl font-black font-heading ${s.color}`}>{s.count}</p>
            <p className="text-xs text-gray-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-body">
          <DataTable
            columns={columns}
            data={filtered}
            searchFields={['SKU', 'Action', 'User', 'Remarks', 'MovementID']}
            loading={loading.stockMovements}
            emptyMessage="No movement records found"
          />
        </div>
      </div>
    </div>
  );
}
