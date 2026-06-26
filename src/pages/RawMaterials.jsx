import React, { useState, useCallback, useReducer } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import DataTable from '@/components/shared/DataTable';
import StatusBadge from '@/components/shared/StatusBadge';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { addRawMaterial, updateRawMaterial, deleteRawMaterial, addVendor } from '@/lib/api';
import { generateMaterialId, generateSKU, generateVendorId, formatCurrency } from '@/lib/utils';
import { UNITS } from '@/lib/constants';
import { Plus, Pencil, Trash2, Boxes, X, Wand2, ListChecks, Edit3, Tag, AlertTriangle, UserPlus } from 'lucide-react';

// ── form reducer (stable dispatch → no cursor jump) ──────────────
function formReducer(state, action) {
  if (action.type === 'SET_FIELD') return { ...state, [action.field]: action.value };
  if (action.type === 'RESET')     return action.payload;
  return state;
}

const EMPTY = {
  MaterialID: '', MaterialName: '', SKU: '', Category: '', Vendor: '',
  Unit: 'Pcs', CostPrice: '', AvailableQuantity: '0',
  MinimumStockLevel: '10', WarehouseLocation: '', Status: 'Active',
};

const SKU_MODE = { CHOOSE: 'choose', CUSTOM: 'custom', AUTO: 'auto' };

// ── Raw material categories (separate from product categories) ────
const DEFAULT_MAT_CATS = [
  'Electronics', 'Mechanical Parts', 'Sensors', 'Power Components',
  'Packaging Material', 'Consumables', 'Hardware', 'Raw Stock', 'Other',
];

function loadMatCategories() {
  try {
    const s = localStorage.getItem('crazinos_mat_categories');
    if (s) return JSON.parse(s);
  } catch {}
  return [...DEFAULT_MAT_CATS];
}
function saveMatCategories(cats) {
  localStorage.setItem('crazinos_mat_categories', JSON.stringify(cats));
}

export default function RawMaterials() {
  const { rawMaterials, setRawMaterials, vendors, setVendors, toast, loading } = useApp();
  const { can } = useAuth();

  const [form, dispatch]          = useReducer(formReducer, EMPTY);
  const [modal, setModal]         = useState(false);
  const [editing, setEditing]     = useState(null);
  const [saving, setSaving]       = useState(false);
  const [confirm, setConfirm]     = useState(null);
  const [catFilter, setCatFilter] = useState('');
  const [skuMode, setSkuMode]     = useState(SKU_MODE.CUSTOM);

  // Category management
  const [categories, setCategories]   = useState(loadMatCategories);
  const [showNewCat, setShowNewCat]   = useState(false);
  const [newCatName, setNewCatName]   = useState('');

  // Quick-add vendor
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [quickVendor, setQuickVendor]     = useState('');
  const [addingVendor, setAddingVendor]   = useState(false);

  const filtered = catFilter ? rawMaterials.filter(m => m.Category === catFilter) : rawMaterials;
  const lowStock  = rawMaterials.filter(m => +(m.AvailableQuantity||0) <= +(m.MinimumStockLevel||10) && +(m.AvailableQuantity||0) > 0);
  const outOfStock = rawMaterials.filter(m => +(m.AvailableQuantity||0) === 0);

  // ── THE CRITICAL FIX ─────────────────────────────────────────────
  // Stable onChange using `name` attribute — dispatch is always the same
  // reference so React never sees onChange prop as changed → no cursor jump
  const handleChange = useCallback((e) => {
    dispatch({ type: 'SET_FIELD', field: e.target.name, value: e.target.value });
  }, []);

  const openAdd = () => {
    dispatch({ type: 'RESET', payload: { ...EMPTY, MaterialID: generateMaterialId() } });
    setEditing(null);
    setSkuMode(SKU_MODE.CUSTOM);
    setShowAddVendor(false);
    setShowNewCat(false);
    setNewCatName('');
    setQuickVendor('');
    setModal(true);
  };

  const openEdit = (row) => {
    dispatch({ type: 'RESET', payload: { ...EMPTY, ...row } });
    setEditing(row);
    setSkuMode(SKU_MODE.CUSTOM);
    setShowAddVendor(false);
    setShowNewCat(false);
    setNewCatName('');
    setQuickVendor('');
    setModal(true);
  };

  const handleSKUMode = (mode) => {
    setSkuMode(mode);
    if (mode === SKU_MODE.AUTO) {
      dispatch({ type: 'SET_FIELD', field: 'SKU', value: generateSKU(form.Category || 'Raw Material') });
    } else if (mode === SKU_MODE.CHOOSE) {
      dispatch({ type: 'SET_FIELD', field: 'SKU', value: '' });
    }
  };

  const regenSKU = () => {
    dispatch({ type: 'SET_FIELD', field: 'SKU', value: generateSKU(form.Category || 'Raw Material') });
  };

  // Inline category creator
  const addCategory = () => {
    const name = newCatName.trim();
    if (!name) return;
    if (categories.includes(name)) { toast.warning('Category already exists'); return; }
    const updated = [...categories, name];
    setCategories(updated);
    saveMatCategories(updated);
    dispatch({ type: 'SET_FIELD', field: 'Category', value: name });
    setNewCatName('');
    setShowNewCat(false);
    toast.success(`Category "${name}" created`);
  };

  // Quick-add vendor inline
  const handleQuickAddVendor = async () => {
    if (!quickVendor.trim()) return;
    setAddingVendor(true);
    try {
      const v = { VendorID: generateVendorId(), VendorName: quickVendor.trim(), Status: 'Active' };
      await addVendor(v);
      setVendors(prev => [...prev, v]);
      dispatch({ type: 'SET_FIELD', field: 'Vendor', value: v.VendorName });
      setQuickVendor('');
      setShowAddVendor(false);
      toast.success(`Vendor "${v.VendorName}" added`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAddingVendor(false);
    }
  };

  const handleSave = async () => {
    if (!form.MaterialName) { toast.error('Material Name is required'); return; }
    const finalSKU  = form.SKU || generateSKU(form.Category || 'Raw Material');
    const finalForm = { ...form, SKU: finalSKU };
    setSaving(true);
    try {
      if (editing) {
        await updateRawMaterial(finalForm);
        setRawMaterials(prev => prev.map(m => m.MaterialID === finalForm.MaterialID ? finalForm : m));
        toast.success('Raw material updated');
      } else {
        const m = { ...finalForm, MaterialID: finalForm.MaterialID || generateMaterialId() };
        await addRawMaterial(m);
        setRawMaterials(prev => [...prev, m]);
        toast.success('Raw material added');
      }
      setModal(false);
    } catch (err) {
      toast.error(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    try {
      await deleteRawMaterial(confirm.MaterialID);
      setRawMaterials(prev => prev.filter(m => m.MaterialID !== confirm.MaterialID));
      toast.success('Material deleted');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setConfirm(null);
    }
  };

  const existingSKUs = rawMaterials
    .filter(m => m.SKU && m.MaterialID !== form.MaterialID)
    .map(m => m.SKU);

  const columns = [
    { key: 'MaterialID',        label: 'ID',       width: 120 },
    { key: 'SKU',               label: 'SKU',      render: v => (
      <span className="font-mono text-xs bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded font-semibold">{v || '—'}</span>
    )},
    { key: 'MaterialName',      label: 'Material', render: (v, row) => (
      <div>
        <p className="font-semibold text-gray-800 dark:text-white">{v}</p>
        {row.Category && <p className="text-xs text-gray-400">{row.Category}</p>}
      </div>
    )},
    { key: 'Vendor',            label: 'Vendor' },
    { key: 'Unit',              label: 'Unit',     width: 70 },
    { key: 'CostPrice',         label: 'Cost',     render: v => formatCurrency(v) },
    { key: 'AvailableQuantity', label: 'Stock',    render: (v, row) => (
      <div className="flex items-center gap-1">
        {+v <= +(row.MinimumStockLevel||10) && <AlertTriangle size={12} className="text-red-400" />}
        <span className={+v <= +(row.MinimumStockLevel||10) ? 'font-bold text-red-500' : 'font-semibold'}>{v || 0}</span>
      </div>
    )},
    { key: 'MinimumStockLevel', label: 'Min Level' },
    { key: 'WarehouseLocation', label: 'Location', render: v => v || '—' },
    { key: 'Status',            label: 'Status',   render: v => <StatusBadge status={v} /> },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Raw Materials</h1>
          <p className="page-subtitle">
            {rawMaterials.length} total
            {lowStock.length > 0 && <span className="text-orange-500 ml-2">· {lowStock.length} low stock</span>}
            {outOfStock.length > 0 && <span className="text-red-500 ml-2">· {outOfStock.length} out of stock</span>}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select value={catFilter} onChange={e => setCatFilter(e.target.value)} className="form-select w-44">
            <option value="">All Categories</option>
            {categories.map(c => <option key={c}>{c}</option>)}
          </select>
          {can('rawMaterials') && (
            <button onClick={openAdd} className="btn btn-primary">
              <Plus size={16} /> Add Material
            </button>
          )}
        </div>
      </div>

      {/* KPI summary row — mirrors Products page */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Materials', value: rawMaterials.length,  color: 'text-gray-900 dark:text-white' },
          { label: 'Active',          value: rawMaterials.filter(m => m.Status === 'Active').length, color: 'text-green-500' },
          { label: 'Low Stock',       value: lowStock.length,      color: 'text-orange-500' },
          { label: 'Out of Stock',    value: outOfStock.length,    color: 'text-red-500' },
        ].map(s => (
          <div key={s.label} className="kpi-card">
            <p className={`text-2xl font-black font-heading ${s.color}`}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {lowStock.length > 0 && (
        <div className="mb-4 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl flex items-center gap-3">
          <AlertTriangle size={18} className="text-amber-500 flex-shrink-0" />
          <p className="text-sm text-amber-700 dark:text-amber-400">
            <strong>{lowStock.length} materials</strong> are below minimum level: {lowStock.slice(0,4).map(m => m.MaterialName).join(', ')}{lowStock.length > 4 ? '…' : ''}
          </p>
        </div>
      )}

      <div className="card">
        <div className="card-body">
          <DataTable
            columns={columns}
            data={filtered}
            searchFields={['MaterialName', 'SKU', 'Vendor', 'Category']}
            loading={loading.rawMaterials}
            emptyMessage="No raw materials added"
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

      {/* ── Modal ── */}
      {modal && (
        <div className="modal-overlay">
          <div className="modal-content max-w-2xl">
            <div className="modal-header">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                  <Boxes size={16} className="text-purple-600" />
                </div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {editing ? 'Edit Raw Material' : 'Add Raw Material'}
                </h2>
              </div>
              <button onClick={() => setModal(false)} className="btn btn-ghost btn-icon"><X size={18} /></button>
            </div>

            <div className="modal-body space-y-4">

              {/* Material Name */}
              <div>
                <label className="form-label">Material Name <span className="text-brand-red">*</span></label>
                <input
                  name="MaterialName"
                  className="form-input"
                  value={form.MaterialName}
                  onChange={handleChange}
                  placeholder="e.g. Arduino Uno, DC Motor, IR Sensor…"
                  autoFocus
                />
              </div>

              {/* SKU section — identical to Products */}
              <div>
                <label className="form-label">SKU</label>
                <div className="flex gap-1.5 mb-2">
                  {[
                    { id: SKU_MODE.CHOOSE, icon: <ListChecks size={13}/>, label: 'Choose Existing' },
                    { id: SKU_MODE.CUSTOM, icon: <Edit3 size={13}/>,      label: 'Type Custom'    },
                    { id: SKU_MODE.AUTO,   icon: <Wand2 size={13}/>,      label: 'Auto-Generate'  },
                  ].map(({ id, icon, label }) => (
                    <button key={id} type="button" onClick={() => handleSKUMode(id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                        skuMode === id
                          ? 'bg-brand-red text-white border-brand-red'
                          : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-brand-red'
                      }`}
                    >{icon} {label}</button>
                  ))}
                </div>

                {skuMode === SKU_MODE.CHOOSE && (
                  <div className="flex gap-2">
                    <select className="form-select flex-1" value={form.SKU}
                      onChange={e => dispatch({ type: 'SET_FIELD', field: 'SKU', value: e.target.value })}>
                      <option value="">— Select existing SKU —</option>
                      {existingSKUs.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <button type="button" onClick={() => setSkuMode(SKU_MODE.CUSTOM)} className="btn btn-outline btn-sm">+ New</button>
                  </div>
                )}
                {skuMode === SKU_MODE.CUSTOM && (
                  <input name="SKU" className="form-input" value={form.SKU} onChange={handleChange}
                    placeholder="e.g. CRZ-RAW-001 (blank = auto on save)" />
                )}
                {skuMode === SKU_MODE.AUTO && (
                  <div className="flex gap-2 items-center">
                    <input className="form-input flex-1 bg-gray-50 dark:bg-gray-800 cursor-not-allowed" value={form.SKU} readOnly />
                    <button type="button" onClick={regenSKU} className="btn btn-outline btn-sm"><Wand2 size={13}/> Re-roll</button>
                  </div>
                )}
              </div>

              {/* Category + Unit */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="form-label mb-0">Category</label>
                    <button type="button" onClick={() => { setShowNewCat(v => !v); setNewCatName(''); }}
                      className="flex items-center gap-1 text-xs text-brand-red hover:underline font-semibold">
                      <Tag size={11} /> {showNewCat ? 'Cancel' : '+ New Category'}
                    </button>
                  </div>
                  {showNewCat ? (
                    <div className="flex gap-1.5">
                      <input
                        className="form-input flex-1 text-sm"
                        value={newCatName}
                        onChange={e => setNewCatName(e.target.value)}
                        placeholder="Category name"
                        onKeyDown={e => e.key === 'Enter' && addCategory()}
                        autoFocus
                      />
                      <button type="button" onClick={addCategory} disabled={!newCatName.trim()}
                        className="btn btn-primary btn-sm">Add</button>
                    </div>
                  ) : (
                    <select className="form-select" value={form.Category}
                      onChange={e => dispatch({ type: 'SET_FIELD', field: 'Category', value: e.target.value })}>
                      <option value="">Select…</option>
                      {categories.map(c => <option key={c}>{c}</option>)}
                    </select>
                  )}
                </div>
                <div>
                  <label className="form-label">Unit</label>
                  <select className="form-select" value={form.Unit}
                    onChange={e => dispatch({ type: 'SET_FIELD', field: 'Unit', value: e.target.value })}>
                    {UNITS.map(u => <option key={u}>{u}</option>)}
                  </select>
                </div>
              </div>

              {/* Vendor with quick-add (Raw Materials HAVE vendor) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="form-label mb-0">Vendor <span className="text-gray-400 font-normal text-xs">(optional)</span></label>
                  <button type="button" onClick={() => { setShowAddVendor(v => !v); setQuickVendor(''); }}
                    className="flex items-center gap-1 text-xs text-brand-red hover:underline font-semibold">
                    <UserPlus size={12} /> {showAddVendor ? 'Cancel' : 'Add New Vendor'}
                  </button>
                </div>
                {showAddVendor ? (
                  <div className="flex gap-2">
                    <input
                      className="form-input flex-1"
                      value={quickVendor}
                      onChange={e => setQuickVendor(e.target.value)}
                      placeholder="Vendor name (e.g. Robocraze)"
                      onKeyDown={e => e.key === 'Enter' && handleQuickAddVendor()}
                      autoFocus
                    />
                    <button type="button" onClick={handleQuickAddVendor}
                      disabled={addingVendor || !quickVendor.trim()} className="btn btn-primary btn-sm">
                      {addingVendor ? '…' : '+ Add'}
                    </button>
                  </div>
                ) : (
                  <select className="form-select" value={form.Vendor || ''}
                    onChange={e => dispatch({ type: 'SET_FIELD', field: 'Vendor', value: e.target.value })}>
                    <option value="">— No vendor —</option>
                    {vendors.map(v => <option key={v.VendorID} value={v.VendorName}>{v.VendorName}</option>)}
                  </select>
                )}
              </div>

              {/* Cost + Location */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Cost Price (₹)</label>
                  <input name="CostPrice" type="number" className="form-input" value={form.CostPrice}
                    onChange={handleChange} placeholder="0.00" />
                </div>
                <div>
                  <label className="form-label">Warehouse Location</label>
                  <input name="WarehouseLocation" className="form-input" value={form.WarehouseLocation}
                    onChange={handleChange} placeholder="A-01-01" />
                </div>
                <div>
                  <label className="form-label">Available Quantity</label>
                  <input name="AvailableQuantity" type="number" className="form-input"
                    value={form.AvailableQuantity} onChange={handleChange} />
                </div>
                <div>
                  <label className="form-label">Minimum Stock Level</label>
                  <input name="MinimumStockLevel" type="number" className="form-input"
                    value={form.MinimumStockLevel} onChange={handleChange} />
                </div>
              </div>

              {/* Status */}
              <div>
                <label className="form-label">Status</label>
                <select className="form-select w-48" value={form.Status}
                  onChange={e => dispatch({ type: 'SET_FIELD', field: 'Status', value: e.target.value })}>
                  <option>Active</option>
                  <option>Inactive</option>
                  <option>Discontinued</option>
                </select>
              </div>
            </div>

            <div className="modal-footer">
              <button onClick={() => setModal(false)} className="btn btn-ghost">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn btn-primary">
                {saving ? 'Saving…' : editing ? 'Update Material' : 'Add Material'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!confirm}
        title="Delete Material"
        message={`Delete "${confirm?.MaterialName}"? This cannot be undone.`}
        onConfirm={confirmDelete}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
