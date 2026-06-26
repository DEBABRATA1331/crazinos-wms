import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import DataTable from '@/components/shared/DataTable';
import StatusBadge from '@/components/shared/StatusBadge';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { addOutbound, dispatchOutbound, deleteOutbound, addStockMovement } from '@/lib/api';
import { generateOutboundId, generateMovementId, formatDate, formatCurrency, today } from '@/lib/utils';
import { OUTBOUND_STATUSES } from '@/lib/constants';
import { Plus, X, PackageOpen, Truck, Printer, Trash2 } from 'lucide-react';

const EMPTY = {
  OutboundID: '', CustomerName: '', CustomerContact: '', DispatchDate: today(),
  DispatchStatus: 'Draft', TrackingNumber: '', Notes: '', ItemType: 'Product'
};

export default function Outbound() {
  const { outbound, setOutbound, products, setProducts, rawMaterials, setRawMaterials, toast, loading } = useApp();
  const { can, user } = useAuth();
  const [modal, setModal]     = useState(false);
  const [form, setForm]       = useState(EMPTY);
  const [items, setItems]     = useState([]);
  const [saving, setSaving]   = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [viewRow, setViewRow] = useState(null);
  const [activeTab, setActiveTab] = useState('Product');

  const openAdd = () => {
    setForm({ ...EMPTY, OutboundID: generateOutboundId(), ItemType: activeTab });
    setItems([{ SKU: '', ProductName: '', Quantity: '', UnitPrice: '' }]);
    setModal(true);
  };

  const addItem = () => setItems(p => [...p, { SKU: '', ProductName: '', Quantity: '', UnitPrice: '' }]);

  const updateItem = (i, field, value) => {
    setItems(prev => {
      const next = [...prev];
      next[i] = { ...next[i], [field]: value };
      if (field === 'SKU') {
        if (form.ItemType === 'Product') {
          const prod = products.find(p => p.SKU === value);
          if (prod) { next[i].ProductName = prod.ProductName; next[i].UnitPrice = prod.SellingPrice || ''; }
        } else {
          const raw = rawMaterials.find(r => r.SKU === value);
          if (raw) { next[i].ProductName = raw.MaterialName; next[i].UnitPrice = '0'; }
        }
      }
      return next;
    });
  };

  const totalAmount = form.ItemType === 'Product' 
    ? items.reduce((s, it) => s + ((+it.Quantity || 0) * (+it.UnitPrice || 0)), 0)
    : 0;

  const handleSave = async () => {
    if (!form.CustomerName) { toast.error(form.ItemType === 'Product' ? 'Customer name required' : 'Destination / Dept required'); return; }
    setSaving(true);
    try {
      const entry = { ...form, Items: items, TotalAmount: totalAmount };
      await addOutbound(entry);
      setOutbound(prev => [...prev, entry]);
      toast.success('Outbound order created');
      setModal(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDispatch = async (row) => {
    try {
      const updated = { ...row, DispatchStatus: 'Dispatched' };
      await dispatchOutbound(updated);

      const isRaw = row.ItemType === 'Raw Material';
      const list = isRaw ? [...rawMaterials] : [...products];
      const stockField = isRaw ? 'AvailableQuantity' : 'CurrentStock';

      for (const item of (row.Items || [])) {
        const qty = +(item.Quantity || 0);
        const idx = list.findIndex(p => p.SKU === item.SKU);
        if (idx >= 0) {
          const newStock = Math.max(0, +(list[idx][stockField] || 0) - qty);
          list[idx] = { ...list[idx], [stockField]: String(newStock) };
        }
        await addStockMovement({
          MovementID: generateMovementId(),
          Date: today(),
          SKU: item.SKU,
          Action: 'Stock Issued',
          Quantity: qty,
          User: user?.name,
          Remarks: `Outbound: ${row.OutboundID} → ${row.CustomerName}` + (isRaw ? ' (Raw Material)' : ''),
        });
      }
      
      if (isRaw) setRawMaterials(list);
      else setProducts(list);

      setOutbound(prev => prev.map(o => o.OutboundID === row.OutboundID ? updated : o));
      toast.success(`Dispatched — stock updated`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const confirmDelete = async () => {
    try {
      await deleteOutbound(confirm.OutboundID);
      setOutbound(prev => prev.filter(o => o.OutboundID !== confirm.OutboundID));
      toast.success('Outbound deleted');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setConfirm(null);
    }
  };

  const columns = [
    { key: 'OutboundID',    label: 'Dispatch ID', render: v => <span className="font-mono text-sm font-semibold text-orange-500">{v}</span> },
    { key: 'CustomerName',  label: activeTab === 'Product' ? 'Customer' : 'Destination', render: v => <span className="font-semibold">{v}</span> },
    { key: 'DispatchDate',  label: 'Date',         render: v => formatDate(v) },
    ...(activeTab === 'Product' ? [{ key: 'TotalAmount',   label: 'Amount',       render: v => formatCurrency(v) }] : []),
    { key: 'TrackingNumber',label: 'Tracking',    render: v => v ? <span className="font-mono text-xs">{v}</span> : '—' },
    { key: 'DispatchStatus',label: 'Status',       render: v => <StatusBadge status={v} /> },
  ];

  const filteredOutbound = outbound.filter(o => (o.ItemType || 'Product') === activeTab);
  const skuList = form.ItemType === 'Product' ? products : rawMaterials;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Outbound (Dispatch)</h1>
          <p className="page-subtitle">Dispatch Orders</p>
        </div>
        <button onClick={openAdd} className="btn btn-primary">
          <Plus size={16} /> New Dispatch
        </button>
      </div>

      <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit mb-6">
        <button onClick={() => setActiveTab('Product')} className={`px-4 py-1.5 text-sm font-semibold rounded-lg ${activeTab === 'Product' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors'}`}>Products</button>
        <button onClick={() => setActiveTab('Raw Material')} className={`px-4 py-1.5 text-sm font-semibold rounded-lg ${activeTab === 'Raw Material' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors'}`}>Raw Materials</button>
      </div>

      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1">
        {['Sales Order', 'Pick', 'Pack', 'Dispatch → Stock Reduced'].map((step, i, arr) => (
          <React.Fragment key={step}>
            <div className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold ${i === 3 ? 'bg-orange-500 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'}`}>
              {step}
            </div>
            {i < arr.length - 1 && <div className="flex-shrink-0 text-gray-300">→</div>}
          </React.Fragment>
        ))}
      </div>

      <div className="card">
        <div className="card-body">
          <DataTable
            columns={columns}
            data={filteredOutbound}
            searchFields={['OutboundID', 'CustomerName', 'DispatchStatus', 'TrackingNumber']}
            loading={loading.outbound}
            emptyMessage={`No outbound orders for ${activeTab.toLowerCase()}s`}
            actions={(row) => (
              <div className="flex gap-1">
                {can('canApprove') && !['Dispatched', 'Cancelled'].includes(row.DispatchStatus) && (
                  <button onClick={() => handleDispatch(row)} className="btn btn-ghost btn-sm btn-icon text-orange-600 hover:bg-orange-50" title="Mark Dispatched">
                    <Truck size={14} />
                  </button>
                )}
                <button onClick={() => setViewRow(row)} className="btn btn-ghost btn-sm btn-icon" title="View Invoice">
                  <Printer size={14} />
                </button>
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
                <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center">
                  <PackageOpen size={16} className="text-orange-600" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">New {form.ItemType} Dispatch</h2>
                  <p className="text-xs text-gray-400">{form.OutboundID}</p>
                </div>
              </div>
              <button onClick={() => setModal(false)} className="btn btn-ghost btn-icon"><X size={18} /></button>
            </div>
            <div className="modal-body space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">{form.ItemType === 'Product' ? 'Customer Name *' : 'Destination / Dept *'}</label>
                  <input className="form-input" value={form.CustomerName} onChange={e => setForm(f => ({ ...f, CustomerName: e.target.value }))} placeholder={form.ItemType === 'Product' ? "Customer / School / Institute" : "Production Dept, R&D, etc"} />
                </div>
                <div>
                  <label className="form-label">Contact / Reference</label>
                  <input className="form-input" value={form.CustomerContact} onChange={e => setForm(f => ({ ...f, CustomerContact: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">Dispatch Date</label>
                  <input type="date" className="form-input" value={form.DispatchDate} onChange={e => setForm(f => ({ ...f, DispatchDate: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.DispatchStatus} onChange={e => setForm(f => ({ ...f, DispatchStatus: e.target.value }))}>
                    {OUTBOUND_STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="form-label">Tracking Number</label>
                  <input className="form-input" value={form.TrackingNumber} onChange={e => setForm(f => ({ ...f, TrackingNumber: e.target.value }))} placeholder="Courier tracking ID (if applicable)" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-sm text-gray-800 dark:text-white">Items to Dispatch</h4>
                  <button onClick={addItem} className="btn btn-outline btn-sm"><Plus size={13} /> Row</button>
                </div>
                <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-700">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>SKU</th>
                        <th>Item Name</th>
                        <th>Qty</th>
                        {form.ItemType === 'Product' && <th>Unit Price</th>}
                        {form.ItemType === 'Product' && <th>Total</th>}
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, i) => {
                        const stockKey = form.ItemType === 'Product' ? 'CurrentStock' : 'AvailableQuantity';
                        const maxStock = skuList.find(p=>p.SKU===item.SKU)?.[stockKey];
                        
                        return (
                          <tr key={i}>
                            <td>
                              <select className="form-select text-xs" value={item.SKU} onChange={e => updateItem(i, 'SKU', e.target.value)}>
                                <option value="">Select SKU</option>
                                {skuList.map(p => <option key={p.SKU || p.ProductID || p.MaterialID} value={p.SKU}>{p.SKU} ({p[stockKey]} in stock)</option>)}
                              </select>
                            </td>
                            <td><input className="form-input text-xs" value={item.ProductName} onChange={e => updateItem(i, 'ProductName', e.target.value)} /></td>
                            <td><input type="number" className="form-input text-xs w-20" value={item.Quantity} onChange={e => updateItem(i, 'Quantity', e.target.value)} max={maxStock} /></td>
                            
                            {form.ItemType === 'Product' && (
                              <td><input type="number" className="form-input text-xs w-24" value={item.UnitPrice} onChange={e => updateItem(i, 'UnitPrice', e.target.value)} /></td>
                            )}
                            {form.ItemType === 'Product' && (
                              <td className="font-semibold text-sm">{formatCurrency((+item.Quantity||0)*(+item.UnitPrice||0))}</td>
                            )}

                            <td>{items.length > 1 && <button onClick={() => setItems(p => p.filter((_, idx) => idx !== i))} className="btn btn-ghost btn-icon btn-sm text-red-400"><X size={13}/></button>}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                    {form.ItemType === 'Product' && (
                      <tfoot>
                        <tr>
                          <td colSpan={4} className="text-right font-bold text-sm pr-4 py-3">Total:</td>
                          <td className="font-black text-brand-red">{formatCurrency(totalAmount)}</td>
                          <td />
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>

              <div>
                <label className="form-label">Notes</label>
                <textarea className="form-input h-16 resize-none" value={form.Notes} onChange={e => setForm(f => ({ ...f, Notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setModal(false)} className="btn btn-ghost">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn btn-primary">
                {saving ? 'Saving…' : 'Create Dispatch'}
              </button>
            </div>
          </div>
        </div>
      )}

      {viewRow && (
        <div className="modal-overlay">
          <div className="modal-content max-w-lg">
            <div className="modal-header">
              <h2 className="font-bold text-gray-900 dark:text-white">Dispatch Invoice — {viewRow.OutboundID}</h2>
              <div className="flex gap-2">
                <button onClick={() => window.print()} className="btn btn-outline btn-sm"><Printer size={14}/> Print</button>
                <button onClick={() => setViewRow(null)} className="btn btn-ghost btn-icon"><X size={18}/></button>
              </div>
            </div>
            <div className="modal-body space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div><p className="form-label">{viewRow.ItemType === 'Product' ? 'Customer' : 'Destination'}</p><p className="font-semibold">{viewRow.CustomerName}</p></div>
                <div><p className="form-label">Status</p><StatusBadge status={viewRow.DispatchStatus} /></div>
                <div><p className="form-label">Dispatch Date</p><p>{formatDate(viewRow.DispatchDate)}</p></div>
                <div><p className="form-label">Tracking</p><p className="font-mono text-xs">{viewRow.TrackingNumber || '—'}</p></div>
                <div><p className="form-label">Type</p><p>{viewRow.ItemType || 'Product'}</p></div>
              </div>
              {viewRow.Items?.length > 0 && (
                <table className="data-table text-xs mt-3">
                  <thead>
                    <tr>
                      <th>SKU</th>
                      <th>Item Name</th>
                      <th>Qty</th>
                      {viewRow.ItemType === 'Product' && <th>Price</th>}
                      {viewRow.ItemType === 'Product' && <th>Total</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {viewRow.Items.map((it, i) => (
                      <tr key={i}>
                        <td className="font-mono">{it.SKU}</td>
                        <td>{it.ProductName}</td>
                        <td>{it.Quantity}</td>
                        {viewRow.ItemType === 'Product' && <td>{formatCurrency(it.UnitPrice)}</td>}
                        {viewRow.ItemType === 'Product' && <td className="font-semibold">{formatCurrency((+it.Quantity||0)*(+it.UnitPrice||0))}</td>}
                      </tr>
                    ))}
                  </tbody>
                  {viewRow.ItemType === 'Product' && (
                    <tfoot>
                      <tr>
                        <td colSpan={4} className="text-right font-bold pr-4">Total</td>
                        <td className="font-black text-brand-red">{formatCurrency(viewRow.TotalAmount)}</td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog isOpen={!!confirm} title="Delete Dispatch" message={`Delete dispatch "${confirm?.OutboundID}"?`} onConfirm={confirmDelete} onCancel={() => setConfirm(null)} />
    </div>
  );
}
