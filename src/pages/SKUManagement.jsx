import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import DataTable from '@/components/shared/DataTable';
import { formatDate } from '@/lib/utils';
import { QrCode, MapPin } from 'lucide-react';
import StatusBadge from '@/components/shared/StatusBadge';

export default function SKUManagement() {
  const { products, loading } = useApp();
  const [locFilter, setLocFilter] = useState('');

  const data = products
    .filter(p => p.SKU)
    .filter(p => !locFilter || (p.WarehouseLocation || '').includes(locFilter));

  const columns = [
    { key: 'SKU', label: 'SKU', render: v => (
      <div className="flex items-center gap-2">
        <QrCode size={14} className="text-gray-400" />
        <span className="font-mono font-semibold text-sm text-brand-red">{v}</span>
      </div>
    )},
    { key: 'ProductName', label: 'Product Name', render: v => (
      <span className="font-semibold text-gray-800 dark:text-white">{v}</span>
    )},
    { key: 'Category', label: 'Category' },
    { key: 'CurrentStock', label: 'Stock', render: (v, row) => (
      <div className="flex items-center gap-2">
        <div className={`w-2 h-2 rounded-full ${+v > +(row.ReorderLevel||5) ? 'bg-green-500' : 'bg-red-500'}`} />
        <span className={`font-bold ${+v <= +(row.ReorderLevel||5) ? 'text-red-500' : 'text-gray-800 dark:text-white'}`}>{v || 0}</span>
      </div>
    )},
    { key: 'Unit', label: 'Unit', width: 80 },
    { key: 'WarehouseLocation', label: 'Location', render: v => v ? (
      <div className="flex items-center gap-1 text-sm">
        <MapPin size={12} className="text-gray-400" /> {v}
      </div>
    ) : '—' },
    { key: 'Status', label: 'Status', render: v => <StatusBadge status={v} /> },
  ];

  // Unique locations
  const locations = [...new Set(products.map(p => p.WarehouseLocation).filter(Boolean))];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">SKU Management</h1>
          <p className="page-subtitle">{data.length} SKUs tracked</p>
        </div>
        <div className="flex items-center gap-3">
          <select className="form-select w-44" value={locFilter} onChange={e => setLocFilter(e.target.value)}>
            <option value="">All Locations</option>
            {locations.map(l => <option key={l}>{l}</option>)}
          </select>
        </div>
      </div>

      {/* SKU Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total SKUs',   value: products.filter(p => p.SKU).length,   color: 'text-blue-500' },
          { label: 'Active SKUs',  value: products.filter(p => p.Status === 'Active').length, color: 'text-green-500' },
          { label: 'Low Stock',    value: products.filter(p => +p.CurrentStock <= +(p.ReorderLevel||5)).length, color: 'text-red-500' },
          { label: 'Out of Stock', value: products.filter(p => +p.CurrentStock === 0).length, color: 'text-gray-500' },
        ].map(s => (
          <div key={s.label} className="kpi-card">
            <p className={`text-2xl font-black font-heading ${s.color}`}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-body">
          <DataTable
            columns={columns}
            data={data}
            searchFields={['SKU', 'ProductName', 'Category', 'WarehouseLocation']}
            loading={loading.products}
            emptyMessage="No SKUs found"
          />
        </div>
      </div>
    </div>
  );
}
