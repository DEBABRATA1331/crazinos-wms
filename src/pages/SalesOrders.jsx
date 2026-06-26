import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import DataTable from '@/components/shared/DataTable';
import StatusBadge from '@/components/shared/StatusBadge';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { addSalesOrder, updateSOStatus, deleteSalesOrder } from '@/lib/api';
import { generateSONumber, formatCurrency, formatDate, today } from '@/lib/utils';
import { SO_STATUSES } from '@/lib/constants';
import { Plus, X, ShoppingCart, CheckCircle, Trash2 } from 'lucide-react';

const EMPTY = {
  SONumber: '', CustomerName: '', CustomerContact: '', CustomerEmail: '',
  Date: today(), ExpectedDelivery: '', Status: 'Draft', Notes: '',
};

export default function SalesOrders() {
  const { salesOrders, setSalesOrders, products, toast, loading } = useApp();
  const { can } = useAuth();
  const [modal, setModal]     = useState(false);
  const [form, setForm]       = useState(EMPTY);
  const [items, setItems]     = useState([]);
  const [saving, setSaving]   = useState(false);
  const [confirm, setConfirm] = useState(null);

  const openAdd = () => {
    setForm({ ...EMPTY, SONumber: generateSONumber() });
    setItems([{ SKU: '', ProductName: '', Quantity: '', UnitPrice: '' }]);
    setModal(true);
  };

  const updateItem = (i, field, value) => {
    setItems(prev => {
      const next = [...prev];
      next[i] = { ...next[i], [field]: value };
      if (field === 'SKU') {
        const prod = products.find(p => p.SKU === value);
        if (prod) { next[i].ProductName = prod.ProductName; next[i].UnitPrice = prod.SellingPrice; }
      }
      return next;
    });
  };

  const totalAmount = items.reduce((s, it) => s + ((+it.Quantity || 0) * (+it.UnitPrice || 0)), 0);

  const handleSave = async () => {
    if (!form.CustomerName) { toast.error('Customer name required'); return; }
    setSaving(true);
    try {
      const so = { ...form, Items: items, TotalAmount: totalAmount };
      await addSalesOrder(so);
      setSalesOrders(prev => [...prev, so]);
      toast.success('Sales order created');
      setModal(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (row, status) => {
    try {
      const updated = { ...row, Status: status };
      await updateSOStatus(updated);
      setSalesOrders(prev => prev.map(s => s.SONumber === row.SONumber ? updated : s));
      toast.success(`SO ${row.SONumber} — ${status}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const confirmDelete = async () => {
    try {
      await deleteSalesOrder(confirm.SONumber);
      setSalesOrders(prev => prev.filter(s => s.SONumber !== confirm.SONumber));
      toast.success('Sales order deleted');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setConfirm(null);
    }
  };

  const columns = [
    { key: 'SONumber',      label: 'SO Number',   render: v => <span className="font-mono text-sm font-semibold text-pink-500">{v}</span> },
    { key: 'CustomerName',  label: 'Customer',     render: v => <span className="font-semibold">{v}</span> },
    { key: 'CustomerContact',label: 'Contact' },
    { key: 'Date',          label: 'Date',          render: v => formatDate(v) },
    { key: 'ExpectedDelivery',label: 'Expected',    render: v => formatDate(v) },
    { key: 'TotalAmount',   label: 'Amount',        render: v => formatCurrency(v) },
    { key: 'Status',        label: 'Status',        render: v => <StatusBadge status={v} /> },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Sales Orders</h1>
          <p className="page-subtitle">{salesOrders.length} total orders</p>
        </div>
        {can('salesOrders') && (
          <button onClick={openAdd} className="btn btn-primary">
            <Plus size={16} /> New SO
          </button>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {['Draft', 'Confirmed', 'Processing', 'Fulfilled'].map(s => (
          <div key={s} className="kpi-card">
            <p className="text-2xl font-black font-heading">{salesOrders.filter(o => o.Status === s).length}</p>
            <StatusBadge status={s} className="mt-1" />
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-body">
          <DataTable
            columns={columns}
            data={salesOrders}
            searchFields={['SONumber', 'CustomerName', 'Status']}
            loading={loading.salesOrders}
            emptyMessage="No sales orders"
            actions={(row) => (
              <div className="flex gap-1">
                {can('canApprove') && row.Status === 'Draft' && (
                  <button onClick={() => handleStatusChange(row, 'Confirmed')} className="btn btn-ghost btn-sm btn-icon text-green-600 hover:bg-green-50" title="Confirm">
                    <CheckCircle size={14} />
                  </button>
                )}
                {can('canDelete') && (
                  <button onClick={() => setConfirm(row)} className="btn btn-ghost btn-sm btn-icon text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
                )}
              </div>
            )}
          />
        </div>
      </div>

      {modal && (
        <div className="modal-overlay">
          <div className="modal-content max-w-3xl">
            <div className="modal-header">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-pink-100 flex items-center justify-center">
                  <ShoppingCart size={16} className="text-pink-600" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">New Sales Order</h2>
                  <p className="text-xs text-gray-400">{form.SONumber}</p>
                </div>
              </div>
              <button onClick={() => setModal(false)} className="btn btn-ghost btn-icon"><X size={18}/></button>
            </div>
            <div className="modal-body space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Customer Name *</label>
                  <input className="form-input" value={form.CustomerName} onChange={e => setForm(f => ({ ...f, CustomerName: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">Contact</label>
                  <input className="form-input" value={form.CustomerContact} onChange={e => setForm(f => ({ ...f, CustomerContact: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.CustomerEmail} onChange={e => setForm(f => ({ ...f, CustomerEmail: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">Order Date</label>
                  <input type="date" className="form-input" value={form.Date} onChange={e => setForm(f => ({ ...f, Date: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">Expected Delivery</label>
                  <input type="date" className="form-input" value={form.ExpectedDelivery} onChange={e => setForm(f => ({ ...f, ExpectedDelivery: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.Status} onChange={e => setForm(f => ({ ...f, Status: e.target.value }))}>
                    {SO_STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              {/* Items */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-sm">Order Items</h4>
                  <button onClick={() => setItems(p => [...p, { SKU: '', ProductName: '', Quantity: '', UnitPrice: '' }])} className="btn btn-outline btn-sm"><Plus size={13}/> Row</button>
                </div>
                <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-700">
                  <table className="data-table">
                    <thead><tr><th>SKU</th><th>Product</th><th>Qty</th><th>Price</th><th>Total</th><th></th></tr></thead>
                    <tbody>
                      {items.map((item, i) => (
                        <tr key={i}>
                          <td>
                            <select className="form-select text-xs" value={item.SKU} onChange={e => updateItem(i, 'SKU', e.target.value)}>
                              <option value="">SKU</option>
                              {products.map(p => <option key={p.ProductID} value={p.SKU}>{p.SKU}</option>)}
                            </select>
                          </td>
                          <td><input className="form-input text-xs" value={item.ProductName} onChange={e => updateItem(i, 'ProductName', e.target.value)} /></td>
                          <td><input type="number" className="form-input text-xs w-20" value={item.Quantity} onChange={e => updateItem(i, 'Quantity', e.target.value)} /></td>
                          <td><input type="number" className="form-input text-xs w-24" value={item.UnitPrice} onChange={e => updateItem(i, 'UnitPrice', e.target.value)} /></td>
                          <td className="font-semibold text-sm">{formatCurrency((+item.Quantity||0)*(+item.UnitPrice||0))}</td>
                          <td>{items.length > 1 && <button onClick={() => setItems(p => p.filter((_, idx) => idx !== i))} className="btn btn-ghost btn-icon btn-sm text-red-400"><X size={13}/></button>}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan={4} className="text-right font-bold pr-4 py-3">Total:</td>
                        <td className="font-black text-brand-red">{formatCurrency(totalAmount)}</td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setModal(false)} className="btn btn-ghost">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn btn-primary">
                {saving ? 'Saving…' : 'Create Sales Order'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog isOpen={!!confirm} title="Delete SO" message={`Delete SO "${confirm?.SONumber}"?`} onConfirm={confirmDelete} onCancel={() => setConfirm(null)} />
    </div>
  );
}
