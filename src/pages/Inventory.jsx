import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import DataTable from '@/components/shared/DataTable';
import { adjustStock, addStockMovement } from '@/lib/api';
import { generateMovementId, formatCurrency, today } from '@/lib/utils';
import { BarChart3, Plus, Minus, RefreshCw, AlertTriangle, Pencil, X } from 'lucide-react';

export default function Inventory() {
  const { products, setProducts, toast, loading } = useApp();
  const { user, can } = useAuth();
  const [adjustModal, setAdjustModal] = useState(null);
  const [adjustForm, setAdjustForm]   = useState({ qty: '', type: 'add', reason: '' });
  const [saving, setSaving]           = useState(false);
  const [filter, setFilter]           = useState('all');

  const filteredProducts = products.filter(p => {
    if (filter === 'lowStock') return +(p.CurrentStock||0) <= +(p.ReorderLevel||5);
    if (filter === 'outOfStock') return +(p.CurrentStock||0) === 0;
    if (filter === 'inStock') return +(p.CurrentStock||0) > +(p.ReorderLevel||5);
    return true;
  });

  const totalStock   = products.reduce((s, p) => s + +(p.CurrentStock||0), 0);
  const totalValue   = products.reduce((s, p) => s + (+(p.CostPrice||0) * +(p.CurrentStock||0)), 0);
  const lowStockCnt  = products.filter(p => +(p.CurrentStock||0) <= +(p.ReorderLevel||5) && +(p.CurrentStock||0) > 0).length;
  const outOfStockCnt= products.filter(p => +(p.CurrentStock||0) === 0).length;

  const handleAdjust = async () => {
    if (!adjustForm.qty || !adjustForm.reason) { toast.error('Quantity and reason required'); return; }
    setSaving(true);
    try {
      const qty      = +adjustForm.qty;
      const current  = +(adjustModal.CurrentStock || 0);
      const newStock = adjustForm.type === 'add' ? current + qty : Math.max(0, current - qty);
      const updated  = { ...adjustModal, CurrentStock: String(newStock) };

      await adjustStock({ ProductID: adjustModal.ProductID, CurrentStock: newStock });
      await addStockMovement({
        MovementID: generateMovementId(),
        Date: today(),
        SKU: adjustModal.SKU,
        Action: 'Stock Adjusted',
        Quantity: adjustForm.type === 'add' ? qty : -qty,
        User: user?.name,
        Remarks: adjustForm.reason,
      });

      setProducts(prev => prev.map(p => p.ProductID === adjustModal.ProductID ? updated : p));
      toast.success(`Stock adjusted: ${adjustModal.ProductName} → ${newStock}`);
      setAdjustModal(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'SKU',          label: 'SKU',     render: v => <span className="font-mono text-xs font-semibold text-brand-red">{v}</span> },
    { key: 'ProductName',  label: 'Product',  render: v => <span className="font-semibold">{v}</span> },
    { key: 'Category',     label: 'Category' },
    { key: 'CurrentStock', label: 'Total Stock',     render: (v, row) => (
      <div className="flex items-center gap-2">
        {+(v||0) <= +(row.ReorderLevel||5) && <AlertTriangle size={12} className="text-red-400" />}
        <span className={`font-bold text-base ${+(v||0) === 0 ? 'text-red-600' : +(v||0) <= +(row.ReorderLevel||5) ? 'text-orange-500' : 'text-green-600'}`}>{v || 0}</span>
      </div>
    )},
    { key: 'ReorderLevel', label: 'Reorder Level' },
    { key: 'Unit',         label: 'Unit',     width: 80 },
    { key: 'CostPrice',    label: 'Cost Price', render: v => formatCurrency(v) },
    { key: 'StockValue',   label: 'Stock Value', sortable: false,
      render: (_, row) => <span className="font-semibold">{formatCurrency((+(row.CostPrice||0)) * (+(row.CurrentStock||0)))}</span>
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Inventory Management</h1>
          <p className="page-subtitle">Live stock levels across all products</p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="kpi-card cursor-pointer" onClick={() => setFilter('all')}>
          <p className="text-2xl font-black font-heading text-gray-900 dark:text-white">{formatCurrency(totalValue)}</p>
          <p className="text-xs text-gray-500 mt-1">Total Inventory Value</p>
        </div>
        <div className="kpi-card cursor-pointer" onClick={() => setFilter('inStock')}>
          <p className="text-2xl font-black font-heading text-green-500">{totalStock.toLocaleString('en-IN')}</p>
          <p className="text-xs text-gray-500 mt-1">Total Units in Stock</p>
        </div>
        <div className="kpi-card cursor-pointer" onClick={() => setFilter('lowStock')}>
          <p className="text-2xl font-black font-heading text-orange-500">{lowStockCnt}</p>
          <p className="text-xs text-gray-500 mt-1">Low Stock Items</p>
        </div>
        <div className="kpi-card cursor-pointer" onClick={() => setFilter('outOfStock')}>
          <p className="text-2xl font-black font-heading text-red-500">{outOfStockCnt}</p>
          <p className="text-xs text-gray-500 mt-1">Out of Stock</p>
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {['all', 'inStock', 'lowStock', 'outOfStock'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${
              filter === f
                ? 'bg-brand-red text-white shadow-brand'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200'
            }`}
          >
            {f === 'all' ? 'All Products' : f === 'inStock' ? 'In Stock' : f === 'lowStock' ? 'Low Stock' : 'Out of Stock'}
          </button>
        ))}
        <span className="ml-auto text-sm text-gray-500 self-center">{filteredProducts.length} results</span>
      </div>

      <div className="card">
        <div className="card-body">
          <DataTable
            columns={columns}
            data={filteredProducts}
            searchFields={['SKU', 'ProductName', 'Category']}
            loading={loading.products}
            emptyMessage="No products match filter"
            actions={can('canEdit') ? (row) => (
              <button
                onClick={() => { setAdjustModal(row); setAdjustForm({ qty: '', type: 'add', reason: '' }); }}
                className="btn btn-ghost btn-sm btn-icon"
                title="Adjust Stock"
              >
                <Pencil size={14} />
              </button>
            ) : undefined}
          />
        </div>
      </div>

      {/* Adjust modal */}
      {adjustModal && (
        <div className="modal-overlay">
          <div className="modal-content max-w-sm">
            <div className="modal-header">
              <div>
                <h2 className="font-bold text-gray-900 dark:text-white">Stock Adjustment</h2>
                <p className="text-xs text-gray-400">{adjustModal.SKU} — {adjustModal.ProductName}</p>
              </div>
              <button onClick={() => setAdjustModal(null)} className="btn btn-ghost btn-icon"><X size={18}/></button>
            </div>
            <div className="modal-body space-y-4">
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-center">
                <p className="text-xs text-gray-500 mb-1">Current Stock</p>
                <p className="text-4xl font-black font-heading text-gray-900 dark:text-white">{adjustModal.CurrentStock || 0}</p>
                <p className="text-xs text-gray-400">{adjustModal.Unit}</p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setAdjustForm(f => ({ ...f, type: 'add' }))}
                  className={`flex-1 btn gap-2 ${adjustForm.type === 'add' ? 'btn-primary' : 'btn-ghost'}`}
                >
                  <Plus size={16} /> Add Stock
                </button>
                <button
                  onClick={() => setAdjustForm(f => ({ ...f, type: 'remove' }))}
                  className={`flex-1 btn gap-2 ${adjustForm.type === 'remove' ? 'btn-danger' : 'btn-ghost'}`}
                >
                  <Minus size={16} /> Remove
                </button>
              </div>

              <div>
                <label className="form-label">Quantity *</label>
                <input type="number" className="form-input" value={adjustForm.qty} min="1"
                  onChange={e => setAdjustForm(f => ({ ...f, qty: e.target.value }))} placeholder="Enter quantity" />
              </div>

              <div>
                <label className="form-label">Reason / Remarks *</label>
                <input className="form-input" value={adjustForm.reason}
                  onChange={e => setAdjustForm(f => ({ ...f, reason: e.target.value }))} placeholder="e.g. Physical count correction" />
              </div>

              {adjustForm.qty && (
                <div className="p-3 bg-brand-red/5 border border-brand-red/20 rounded-xl text-center">
                  <p className="text-xs text-gray-500 mb-1">New Stock Will Be</p>
                  <p className="text-2xl font-black font-heading text-brand-red">
                    {adjustForm.type === 'add'
                      ? +(adjustModal.CurrentStock||0) + (+adjustForm.qty||0)
                      : Math.max(0, +(adjustModal.CurrentStock||0) - (+adjustForm.qty||0))
                    }
                  </p>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button onClick={() => setAdjustModal(null)} className="btn btn-ghost">Cancel</button>
              <button onClick={handleAdjust} disabled={saving} className="btn btn-primary">
                {saving ? 'Saving…' : 'Confirm Adjustment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
