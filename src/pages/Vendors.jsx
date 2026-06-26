import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import DataTable from '@/components/shared/DataTable';
import StatusBadge from '@/components/shared/StatusBadge';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { addVendor, updateVendor, deleteVendor } from '@/lib/api';
import { generateVendorId } from '@/lib/utils';
import { INDIAN_STATES, PAYMENT_TERMS } from '@/lib/constants';
import { Plus, Pencil, Trash2, Truck, X, Mail, Phone, MapPin } from 'lucide-react';

const EMPTY = {
  VendorID: '', VendorName: '', ContactPerson: '', Mobile: '', Email: '',
  GST: '', Address: '', City: '', State: '', Pincode: '',
  ProductsSupplied: '', PaymentTerms: 'Net 30', Status: 'Active',
};

export default function Vendors() {
  const { vendors, setVendors, toast, loading } = useApp();
  const { can } = useAuth();
  const [modal, setModal]     = useState(false);
  const [form, setForm]       = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving]   = useState(false);
  const [confirm, setConfirm] = useState(null);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY, VendorID: generateVendorId() });
    setModal(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({ ...EMPTY, ...row });
    setModal(true);
  };

  const handleSave = async () => {
    if (!form.VendorName || !form.Mobile) {
      toast.error('Vendor Name and Mobile are required');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateVendor(form);
        setVendors(prev => prev.map(v => v.VendorID === form.VendorID ? form : v));
        toast.success('Vendor updated');
      } else {
        const v = { ...form, VendorID: form.VendorID || generateVendorId() };
        await addVendor(v);
        setVendors(prev => [...prev, v]);
        toast.success('Vendor added');
      }
      setModal(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    try {
      await deleteVendor(confirm.VendorID);
      setVendors(prev => prev.filter(v => v.VendorID !== confirm.VendorID));
      toast.success('Vendor deleted');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setConfirm(null);
    }
  };

  const columns = [
    { key: 'VendorID',    label: 'Vendor ID',  width: 120 },
    { key: 'VendorName',  label: 'Vendor', render: (v, row) => (
      <div>
        <p className="font-semibold text-gray-800 dark:text-white">{v}</p>
        <p className="text-xs text-gray-400">{row.ContactPerson}</p>
      </div>
    )},
    { key: 'Mobile',  label: 'Mobile',   render: v => (
      <div className="flex items-center gap-1 text-sm"><Phone size={12} className="text-gray-400" /> {v}</div>
    )},
    { key: 'Email',   label: 'Email',    render: v => (
      <div className="flex items-center gap-1 text-sm"><Mail size={12} className="text-gray-400" /> {v || '—'}</div>
    )},
    { key: 'City',    label: 'Location', render: (v, row) => `${v || ''}${row.State ? ', '+row.State : ''}`},
    { key: 'PaymentTerms', label: 'Payment' },
    { key: 'GST',     label: 'GST No.',  render: v => <span className="font-mono text-xs">{v || '—'}</span> },
    { key: 'Status',  label: 'Status',   render: v => <StatusBadge status={v} /> },
  ];

  const F = ({ label, field, type = 'text', placeholder = '' }) => (
    <div>
      <label className="form-label">{label}</label>
      <input type={type} className="form-input" placeholder={placeholder}
        value={form[field] || ''} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))} />
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Vendor Management</h1>
          <p className="page-subtitle">{vendors.length} registered vendors</p>
        </div>
        {can('vendors') && (
          <button onClick={openAdd} className="btn btn-primary">
            <Plus size={16} /> Add Vendor
          </button>
        )}
      </div>

      <div className="card">
        <div className="card-body">
          <DataTable
            columns={columns}
            data={vendors}
            searchFields={['VendorName', 'ContactPerson', 'Mobile', 'Email', 'City', 'GST']}
            loading={loading.vendors}
            emptyMessage="No vendors registered"
            actions={can('canEdit') ? (row) => (
              <div className="flex gap-1">
                <button onClick={() => openEdit(row)} className="btn btn-ghost btn-sm btn-icon"><Pencil size={14} /></button>
                {can('canDelete') && (
                  <button onClick={() => setConfirm(row)} className="btn btn-ghost btn-sm btn-icon text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
                )}
              </div>
            ) : undefined}
          />
        </div>
      </div>

      {modal && (
        <div className="modal-overlay">
          <div className="modal-content max-w-2xl">
            <div className="modal-header">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-teal-100 flex items-center justify-center">
                  <Truck size={16} className="text-teal-600" />
                </div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {editing ? 'Edit Vendor' : 'Add New Vendor'}
                </h2>
              </div>
              <button onClick={() => setModal(false)} className="btn btn-ghost btn-icon"><X size={18} /></button>
            </div>
            <div className="modal-body">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <F label="Vendor Name *" field="VendorName" placeholder="ABC Supplies Pvt Ltd" />
                </div>
                <F label="Contact Person" field="ContactPerson" placeholder="Rajesh Kumar" />
                <F label="Mobile *" field="Mobile" type="tel" placeholder="+91 98765 43210" />
                <F label="Email" field="Email" type="email" placeholder="vendor@email.com" />
                <F label="GST Number" field="GST" placeholder="22AAAAA0000A1Z5" />
                <div className="col-span-2">
                  <F label="Address" field="Address" placeholder="Street address" />
                </div>
                <F label="City" field="City" placeholder="Mumbai" />
                <div>
                  <label className="form-label">State</label>
                  <select className="form-select" value={form.State || ''} onChange={e => setForm(f => ({ ...f, State: e.target.value }))}>
                    <option value="">Select State</option>
                    {INDIAN_STATES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <F label="Pincode" field="Pincode" placeholder="400001" />
                <div>
                  <label className="form-label">Payment Terms</label>
                  <select className="form-select" value={form.PaymentTerms || 'Net 30'} onChange={e => setForm(f => ({ ...f, PaymentTerms: e.target.value }))}>
                    {PAYMENT_TERMS.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <F label="Products Supplied" field="ProductsSupplied" placeholder="Arduino, Sensors, Breadboards…" />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setModal(false)} className="btn btn-ghost">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn btn-primary">
                {saving ? 'Saving…' : editing ? 'Update Vendor' : 'Add Vendor'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!confirm}
        title="Delete Vendor"
        message={`Delete vendor "${confirm?.VendorName}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
