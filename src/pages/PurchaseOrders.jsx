import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import DataTable from '@/components/shared/DataTable';
import StatusBadge from '@/components/shared/StatusBadge';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { addPurchaseOrder, updatePOStatus, deletePurchaseOrder } from '@/lib/api';
import { generatePONumber, formatCurrency, formatDate, today } from '@/lib/utils';
import { PO_STATUSES } from '@/lib/constants';
import { Plus, Pencil, Trash2, ClipboardList, X, Check, CheckCheck } from 'lucide-react';

const EMPTY_PO = {
  PONumber: '', Vendor: '', Date: today(), ExpectedDelivery: '',
  Status: 'Pending', TotalAmount: 0, Notes: '',
};
const EMPTY_ITEM = { SKU: '', Product: '', Quantity: '', UnitPrice: '' };

export default function PurchaseOrders() {
  const { purchaseOrders, setPurchaseOrders, vendors, products, toast, loading } = useApp();
  const { can } = useAuth();
  const [modal, setModal]       = useState(false);
  const [form, setForm]         = useState(EMPTY_PO);
  const [items, setItems]       = useState([{ ...EMPTY_ITEM }]);
  const [editing, setEditing]   = useState(null);
  const [saving, setSaving]     = useState(false);
  const [confirm, setConfirm]   = useState(null);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_PO, PONumber: generatePONumber() });
    setItems([{ ...EMPTY_ITEM }]);
    setModal(true);
  };

  const addItem  = () => setItems(prev => [...prev, { ...EMPTY_ITEM }]);
  const removeItem = (i) => setItems(prev => prev.filter((_, idx) => idx !== i));
  const updateItem = (i, field, value) => {
    setItems(prev => {
      const next = [...prev];
      next[i] = { ...next[i], [field]: value };
      if (field === 'SKU') {
        const prod = products.find(p => p.SKU === value);
        if (prod) next[i].Product = prod.ProductName;
        if (prod) next[i].UnitPrice = prod.CostPrice;
      }
      return next;
    });
  };

  const totalAmount = items.reduce((s, it) => s + ((+it.Quantity || 0) * (+it.UnitPrice || 0)), 0);

  const handleSave = async () => {
    if (!form.Vendor) { toast.error('Select a vendor'); return; }
    if (items.every(it => !it.SKU && !it.Product)) { toast.error('Add at least one item'); return; }
    setSaving(true);
    try {
      const po = { ...form, TotalAmount: totalAmount, Items: items.filter(it => it.Product || it.SKU) };
      if (editing) {
        await updatePOStatus(po);
        setPurchaseOrders(prev => prev.map(p => p.PONumber === form.PONumber ? po : p));
        toast.success('Purchase order updated');
      } else {
        await addPurchaseOrder(po);
        setPurchaseOrders(prev => [...prev, po]);
        toast.success('Purchase order created');
      }
      setModal(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (row) => {
    try {
      const updated = { ...row, Status: 'Approved' };
      await updatePOStatus(updated);
      setPurchaseOrders(prev => prev.map(p => p.PONumber === row.PONumber ? updated : p));
      toast.success(`PO ${row.PONumber} approved`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const confirmDelete = async () => {
    try {
      await deletePurchaseOrder(confirm.PONumber);
      setPurchaseOrders(prev => prev.filter(p => p.PONumber !== confirm.PONumber));
      toast.success('PO deleted');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setConfirm(null);
    }
  };

  const columns = [
    { key: 'PONumber',  label: 'PO Number', render: v => <span className="font-mono font-semibold text-sm text-brand-red">{v}</span> },
    { key: 'Vendor',    label: 'Vendor',    render: v => <span className="font-semibold">{v}</span> },
    { key: 'Date',      label: 'Date',      render: v => formatDate(v) },
    { key: 'ExpectedDelivery', label: 'Expected', render: v => formatDate(v) },
    { key: 'TotalAmount', label: 'Amount',  render: v => <span className="font-semibold">{formatCurrency(v)}</span> },
    { key: 'Status',    label: 'Status',    render: v => <StatusBadge status={v} /> },
  ];

  const statusColors = { Pending: 'badge-warning', Approved: 'badge-success', 'Partially Received': 'badge-info', Completed: 'badge-success', Cancelled: 'badge-danger' };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Purchase Orders</h1>
          <p className="page-subtitle">{purchaseOrders.length} orders · {purchaseOrders.filter(p => p.Status === 'Pending').length} pending</p>
        </div>
        {can('purchaseOrders') && (
          <button onClick={openAdd} className="btn btn-primary">
            <Plus size={16} /> Create PO
          </button>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {PO_STATUSES.slice(0, 4).map(status => (
          <div key={status} className="kpi-card">
            <p className="text-2xl font-black font-heading">{purchaseOrders.filter(p => p.Status === status).length}</p>
            <StatusBadge status={status} className="mt-1" />
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-body">
          <DataTable
            columns={columns}
            data={purchaseOrders}
            searchFields={['PONumber', 'Vendor', 'Status']}
            loading={loading.purchaseOrders}
            emptyMessage="No purchase orders"
            actions={(row) => (
              <div className="flex gap-1">
                {can('canApprove') && row.Status === 'Pending' && (
                  <button onClick={() => handleApprove(row)} className="btn btn-ghost btn-sm btn-icon text-green-600 hover:bg-green-50" title="Approve">
                    <CheckCheck size={14} />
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
                <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center">
                  <ClipboardList size={16} className="text-indigo-600" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">Create Purchase Order</h2>
                  <p className="text-xs text-gray-400">{form.PONumber}</p>
                </div>
              </div>
              <button onClick={() => setModal(false)} className="btn btn-ghost btn-icon"><X size={18} /></button>
            </div>
            <div className="modal-body space-y-5">
              {/* PO Header */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Vendor *</label>
                  <select className="form-select" value={form.Vendor} onChange={e => setForm(f => ({ ...f, Vendor: e.target.value }))}>
                    <option value="">Select Vendor</option>
                    {vendors.map(v => <option key={v.VendorID}>{v.VendorName}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">PO Date</label>
                  <input type="date" className="form-input" value={form.Date} onChange={e => setForm(f => ({ ...f, Date: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">Expected Delivery</label>
                  <input type="date" className="form-input" value={form.ExpectedDelivery} onChange={e => setForm(f => ({ ...f, ExpectedDelivery: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.Status} onChange={e => setForm(f => ({ ...f, Status: e.target.value }))}>
                    {PO_STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              {/* PO Items */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-gray-800 dark:text-white">Order Items</h4>
                  <button onClick={addItem} className="btn btn-outline btn-sm"><Plus size={14} /> Add Row</button>
                </div>
                <div className="rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>SKU</th>
                        <th>Product</th>
                        <th>Qty</th>
                        <th>Unit Price (₹)</th>
                        <th>Total</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, i) => (
                        <tr key={i}>
                          <td>
                            <select className="form-select text-xs" value={item.SKU} onChange={e => updateItem(i, 'SKU', e.target.value)}>
                              <option value="">Select SKU</option>
                              {products.map(p => <option key={p.ProductID} value={p.SKU}>{p.SKU}</option>)}
                            </select>
                          </td>
                          <td>
                            <input className="form-input text-xs" value={item.Product} onChange={e => updateItem(i, 'Product', e.target.value)} placeholder="Product name" />
                          </td>
                          <td>
                            <input type="number" className="form-input text-xs w-20" value={item.Quantity} onChange={e => updateItem(i, 'Quantity', e.target.value)} placeholder="0" />
                          </td>
                          <td>
                            <input type="number" className="form-input text-xs w-24" value={item.UnitPrice} onChange={e => updateItem(i, 'UnitPrice', e.target.value)} placeholder="0.00" />
                          </td>
                          <td className="font-semibold text-sm">
                            {formatCurrency((+item.Quantity || 0) * (+item.UnitPrice || 0))}
                          </td>
                          <td>
                            {items.length > 1 && (
                              <button onClick={() => removeItem(i)} className="btn btn-ghost btn-icon btn-sm text-red-400">
                                <X size={14} />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan={4} className="text-right font-bold text-sm text-gray-700 dark:text-gray-300 pr-4 py-3">Total Amount:</td>
                        <td className="font-black text-brand-red text-base">{formatCurrency(totalAmount)}</td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              <div>
                <label className="form-label">Notes</label>
                <textarea className="form-input h-20 resize-none" value={form.Notes} onChange={e => setForm(f => ({ ...f, Notes: e.target.value }))} placeholder="Special instructions…" />
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setModal(false)} className="btn btn-ghost">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn btn-primary">
                {saving ? 'Saving…' : 'Create Purchase Order'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog isOpen={!!confirm} title="Delete PO" message={`Delete PO "${confirm?.PONumber}"?`} onConfirm={confirmDelete} onCancel={() => setConfirm(null)} />
    </div>
  );
}
