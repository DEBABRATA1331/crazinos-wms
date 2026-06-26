import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import DataTable from '@/components/shared/DataTable';
import StatusBadge from '@/components/shared/StatusBadge';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { addInbound, approveInbound, deleteInbound, addStockMovement } from '@/lib/api';
import { generateInboundId, generateMovementId, formatDate, today } from '@/lib/utils';
import { Plus, X, PackageCheck, CheckCircle, Printer, Trash2 } from 'lucide-react';

const EMPTY = {
  InboundID: '', PONumber: '', Vendor: '', ReceivedDate: today(),
  ReceivedBy: '', Status: 'Pending', Notes: '', ItemType: 'Product'
};

export default function Inbound() {
  const { inbound, setInbound, purchaseOrders, vendors, products, setProducts, rawMaterials, setRawMaterials, toast, loading } = useApp();
  const { can, user } = useAuth();
  const [modal, setModal]     = useState(false);
  const [form, setForm]       = useState(EMPTY);
  const [items, setItems]     = useState([]);
  const [saving, setSaving]   = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [viewRow, setViewRow] = useState(null);
  const [activeTab, setActiveTab] = useState('Product');

  const openAdd = () => {
    setForm({ ...EMPTY, InboundID: generateInboundId(), ReceivedBy: user?.name || '', ItemType: activeTab });
    setItems([{ SKU: '', ProductName: '', QuantityReceived: '', QuantityAccepted: '', QuantityRejected: '0' }]);
    setModal(true);
  };

  const addItem = () => setItems(prev => [...prev, { SKU: '', ProductName: '', QuantityReceived: '', QuantityAccepted: '', QuantityRejected: '0' }]);

  const updateItem = (i, field, value) => {
    setItems(prev => {
      const next = [...prev];
      next[i] = { ...next[i], [field]: value };
      if (field === 'SKU') {
        if (form.ItemType === 'Product') {
          const prod = products.find(p => p.SKU === value);
          if (prod) next[i].ProductName = prod.ProductName;
        } else {
          const raw = rawMaterials.find(r => r.SKU === value);
          if (raw) next[i].ProductName = raw.MaterialName;
        }
      }
      return next;
    });
  };

  const handleSave = async () => {
    if (!form.Vendor) { toast.error('Select a vendor'); return; }
    setSaving(true);
    try {
      const entry = { ...form, Items: items };
      await addInbound(entry);
      setInbound(prev => [...prev, entry]);
      toast.success('Inbound entry created');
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
      await approveInbound(updated);

      const isRaw = row.ItemType === 'Raw Material';
      const list = isRaw ? [...rawMaterials] : [...products];
      const stockField = isRaw ? 'AvailableQuantity' : 'CurrentStock';

      for (const item of (row.Items || [])) {
        const qty = +(item.QuantityAccepted || item.QuantityReceived || 0);
        const idx = list.findIndex(p => p.SKU === item.SKU);
        if (idx >= 0) {
          list[idx] = {
            ...list[idx],
            [stockField]: String(+(list[idx][stockField] || 0) + qty),
          };
        }
        await addStockMovement({
          MovementID: generateMovementId(),
          Date: today(),
          SKU: item.SKU,
          Action: 'Stock Received',
          Quantity: qty,
          User: user?.name,
          Remarks: `GRN: ${row.InboundID}` + (isRaw ? ' (Raw Material)' : ''),
        });
      }
      
      if (isRaw) setRawMaterials(list);
      else setProducts(list);

      setInbound(prev => prev.map(i => i.InboundID === row.InboundID ? updated : i));
      toast.success(`GRN ${row.InboundID} approved — stock updated`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const confirmDelete = async () => {
    try {
      await deleteInbound(confirm.InboundID);
      setInbound(prev => prev.filter(i => i.InboundID !== confirm.InboundID));
      toast.success('Inbound entry deleted');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setConfirm(null);
    }
  };

  const columns = [
    { key: 'InboundID',    label: 'GRN ID',     render: v => <span className="font-mono text-sm font-semibold text-brand-red">{v}</span> },
    { key: 'PONumber',     label: 'PO Number',   render: v => <span className="font-mono text-xs">{v || '—'}</span> },
    { key: 'Vendor',       label: 'Vendor',      render: v => <span className="font-semibold">{v}</span> },
    { key: 'ReceivedDate', label: 'Date',         render: v => formatDate(v) },
    { key: 'ReceivedBy',   label: 'Received By' },
    { key: 'Status',       label: 'Status',       render: v => <StatusBadge status={v} /> },
  ];

  const filteredInbound = inbound.filter(i => (i.ItemType || 'Product') === activeTab);
  const skuList = form.ItemType === 'Product' ? products : rawMaterials;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Inbound (GRN)</h1>
          <p className="page-subtitle">Goods Receipt Notes</p>
        </div>
        <button onClick={openAdd} className="btn btn-primary">
          <Plus size={16} /> New GRN
        </button>
      </div>

      <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit mb-6">
        <button onClick={() => setActiveTab('Product')} className={`px-4 py-1.5 text-sm font-semibold rounded-lg ${activeTab === 'Product' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors'}`}>Products</button>
        <button onClick={() => setActiveTab('Raw Material')} className={`px-4 py-1.5 text-sm font-semibold rounded-lg ${activeTab === 'Raw Material' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors'}`}>Raw Materials</button>
      </div>

      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1">
        {['Purchase Order', 'Goods Received', 'Inspection', 'Approved → Stock Updated'].map((step, i, arr) => (
          <React.Fragment key={step}>
            <div className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold ${i === 1 ? 'bg-brand-red text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'}`}>
              {step}
            </div>
            {i < arr.length - 1 && <div className="flex-shrink-0 text-gray-300 dark:text-gray-600">→</div>}
          </React.Fragment>
        ))}
      </div>

      <div className="card">
        <div className="card-body">
          <DataTable
            columns={columns}
            data={filteredInbound}
            searchFields={['InboundID', 'PONumber', 'Vendor', 'Status']}
            loading={loading.inbound}
            emptyMessage={`No inbound entries for ${activeTab.toLowerCase()}s`}
            actions={(row) => (
              <div className="flex gap-1">
                {can('canApprove') && row.Status === 'Pending' && (
                  <button onClick={() => handleApprove(row)} className="btn btn-ghost btn-sm btn-icon text-green-600 hover:bg-green-50" title="Approve & Update Stock">
                    <CheckCircle size={14} />
                  </button>
                )}
                <button onClick={() => setViewRow(row)} className="btn btn-ghost btn-sm btn-icon" title="View GRN">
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
                <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
                  <PackageCheck size={16} className="text-green-600" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">New {form.ItemType} GRN</h2>
                  <p className="text-xs text-gray-400">{form.InboundID}</p>
                </div>
              </div>
              <button onClick={() => setModal(false)} className="btn btn-ghost btn-icon"><X size={18} /></button>
            </div>
            <div className="modal-body space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Link to PO</label>
                  <select className="form-select" value={form.PONumber} onChange={e => {
                    const po = purchaseOrders.find(p => p.PONumber === e.target.value);
                    setForm(f => ({ ...f, PONumber: e.target.value, Vendor: po?.Vendor || f.Vendor }));
                  }}>
                    <option value="">No PO (Direct Receipt)</option>
                    {purchaseOrders.map(po => <option key={po.PONumber} value={po.PONumber}>{po.PONumber} — {po.Vendor}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Vendor *</label>
                  <select className="form-select" value={form.Vendor} onChange={e => setForm(f => ({ ...f, Vendor: e.target.value }))}>
                    <option value="">Select Vendor</option>
                    {vendors.map(v => <option key={v.VendorID}>{v.VendorName}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Received Date</label>
                  <input type="date" className="form-input" value={form.ReceivedDate} onChange={e => setForm(f => ({ ...f, ReceivedDate: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">Received By</label>
                  <input className="form-input" value={form.ReceivedBy} onChange={e => setForm(f => ({ ...f, ReceivedBy: e.target.value }))} />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-gray-800 dark:text-white text-sm">Items Received</h4>
                  <button onClick={addItem} className="btn btn-outline btn-sm"><Plus size={13} /> Row</button>
                </div>
                <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-700">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>SKU</th>
                        <th>Item Name</th>
                        <th>Qty Received</th>
                        <th>Qty Accepted</th>
                        <th>Qty Rejected</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, i) => (
                        <tr key={i}>
                          <td>
                            <select className="form-select text-xs" value={item.SKU} onChange={e => updateItem(i, 'SKU', e.target.value)}>
                              <option value="">Select SKU</option>
                              {skuList.map(p => <option key={p.SKU} value={p.SKU}>{p.SKU}</option>)}
                            </select>
                          </td>
                          <td><input className="form-input text-xs" value={item.ProductName} onChange={e => updateItem(i, 'ProductName', e.target.value)} /></td>
                          <td><input type="number" className="form-input text-xs w-20" value={item.QuantityReceived} onChange={e => updateItem(i, 'QuantityReceived', e.target.value)} /></td>
                          <td><input type="number" className="form-input text-xs w-20" value={item.QuantityAccepted} onChange={e => updateItem(i, 'QuantityAccepted', e.target.value)} /></td>
                          <td><input type="number" className="form-input text-xs w-20" value={item.QuantityRejected} onChange={e => updateItem(i, 'QuantityRejected', e.target.value)} /></td>
                          <td>
                            {items.length > 1 && <button onClick={() => setItems(p => p.filter((_, idx) => idx !== i))} className="btn btn-ghost btn-icon btn-sm text-red-400"><X size={13} /></button>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setModal(false)} className="btn btn-ghost">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn btn-primary">
                {saving ? 'Saving…' : 'Create GRN'}
              </button>
            </div>
          </div>
        </div>
      )}

      {viewRow && (
        <div className="modal-overlay">
          <div className="modal-content max-w-lg">
            <div className="modal-header">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">GRN — {viewRow.InboundID}</h2>
              <div className="flex gap-2">
                <button onClick={() => window.print()} className="btn btn-outline btn-sm"><Printer size={14} /> Print</button>
                <button onClick={() => setViewRow(null)} className="btn btn-ghost btn-icon"><X size={18} /></button>
              </div>
            </div>
            <div className="modal-body space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div><p className="form-label">GRN ID</p><p className="font-mono font-semibold">{viewRow.InboundID}</p></div>
                <div><p className="form-label">Status</p><StatusBadge status={viewRow.Status} /></div>
                <div><p className="form-label">Type</p><p>{viewRow.ItemType || 'Product'}</p></div>
                <div><p className="form-label">Vendor</p><p>{viewRow.Vendor}</p></div>
                <div><p className="form-label">Date</p><p>{formatDate(viewRow.ReceivedDate)}</p></div>
                <div><p className="form-label">PO Number</p><p className="font-mono">{viewRow.PONumber || '—'}</p></div>
              </div>
              {viewRow.Items?.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-700 mt-3">
                  <table className="data-table text-xs">
                    <thead><tr><th>SKU</th><th>Item Name</th><th>Received</th><th>Accepted</th><th>Rejected</th></tr></thead>
                    <tbody>
                      {viewRow.Items.map((it, i) => (
                        <tr key={i}>
                          <td className="font-mono">{it.SKU}</td>
                          <td>{it.ProductName}</td>
                          <td>{it.QuantityReceived}</td>
                          <td className="text-green-600 font-semibold">{it.QuantityAccepted}</td>
                          <td className="text-red-500">{it.QuantityRejected || 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog isOpen={!!confirm} title="Delete GRN" message={`Delete GRN "${confirm?.InboundID}"?`} onConfirm={confirmDelete} onCancel={() => setConfirm(null)} />
    </div>
  );
}
