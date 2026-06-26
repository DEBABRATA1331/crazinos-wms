import React, { useState, useCallback, useReducer } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import DataTable from '@/components/shared/DataTable';
import StatusBadge from '@/components/shared/StatusBadge';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { addProduct, updateProduct, deleteProduct } from '@/lib/api';
import { addStockMovement } from '@/lib/api';
import { generateProductId, generateSKU, formatCurrency, today } from '@/lib/utils';
import { PRODUCT_CATEGORIES, UNITS } from '@/lib/constants';
import { Plus, Pencil, Trash2, Package, X, Wand2, ListChecks, Edit3, Tag, AlertTriangle } from 'lucide-react';

// ── form reducer ─────────────────────────────────────────────────
// Using useReducer keeps the dispatch function identity stable → no cursor jump
function formReducer(state, action) {
  if (action.type === 'SET_FIELD') return { ...state, [action.field]: action.value };
  if (action.type === 'RESET')     return action.payload;
  return state;
}

const EMPTY = {
  ProductID: '', SKU: '', ProductName: '', Category: '', Brand: 'CRAZiNOS',
  Unit: 'Pcs', CostPrice: '', SellingPrice: '', ReorderLevel: '5',
  CurrentStock: '0', WarehouseLocation: '', Status: 'Active',
};

const SKU_MODE = { CHOOSE: 'choose', CUSTOM: 'custom', AUTO: 'auto' };

// ── saved categories in localStorage ─────────────────────────────
function loadCategories() {
  try {
    const saved = localStorage.getItem('crazinos_product_categories');
    if (saved) return JSON.parse(saved);
  } catch {}
  return [...PRODUCT_CATEGORIES];
}
function saveCategories(cats) {
  localStorage.setItem('crazinos_product_categories', JSON.stringify(cats));
}

export default function Products() {
  const { products, setProducts, toast, loading } = useApp();
  const { can, user } = useAuth();

  const [form, dispatch]          = useReducer(formReducer, EMPTY);
  const [modal, setModal]         = useState(false);
  const [editing, setEditing]     = useState(null);
  const [saving, setSaving]       = useState(false);
  const [confirm, setConfirm]     = useState(null);
  const [catFilter, setCatFilter] = useState('');
  const [skuMode, setSkuMode]     = useState(SKU_MODE.CUSTOM);

  // Category management
  const [categories, setCategories]   = useState(loadCategories);
  const [showNewCat, setShowNewCat]   = useState(false);
  const [newCatName, setNewCatName]   = useState('');

  const filtered = catFilter ? products.filter(p => p.Category === catFilter) : products;
  const lowStock = products.filter(p => +(p.CurrentStock||0) <= +(p.ReorderLevel||5) && +(p.CurrentStock||0) > 0);
  const outOfStock = products.filter(p => +(p.CurrentStock||0) === 0);

  // ── THE CRITICAL FIX: single stable onChange for all text inputs ──
  // Because `dispatch` is stable (from useReducer), this function never
  // changes identity, so React never sees onChange prop as "new" → no cursor jump
  const handleChange = useCallback((e) => {
    dispatch({ type: 'SET_FIELD', field: e.target.name, value: e.target.value });
  }, []);

  const openAdd = () => {
    dispatch({ type: 'RESET', payload: { ...EMPTY, ProductID: generateProductId() } });
    setEditing(null);
    setSkuMode(SKU_MODE.CUSTOM);
    setShowNewCat(false);
    setNewCatName('');
    setModal(true);
  };

  const openEdit = (row) => {
    dispatch({ type: 'RESET', payload: { ...EMPTY, ...row } });
    setEditing(row);
    setSkuMode(SKU_MODE.CUSTOM);
    setShowNewCat(false);
    setNewCatName('');
    setModal(true);
  };

  const handleSKUMode = (mode) => {
    setSkuMode(mode);
    if (mode === SKU_MODE.AUTO) {
      dispatch({ type: 'SET_FIELD', field: 'SKU', value: generateSKU(form.Category || 'Other') });
    } else if (mode === SKU_MODE.CHOOSE) {
      dispatch({ type: 'SET_FIELD', field: 'SKU', value: '' });
    }
  };

  const regenSKU = () => {
    dispatch({ type: 'SET_FIELD', field: 'SKU', value: generateSKU(form.Category || 'Other') });
  };

  // Inline category creator
  const addCategory = () => {
    const name = newCatName.trim();
    if (!name) return;
    if (categories.includes(name)) { toast.warning('Category already exists'); return; }
    const updated = [...categories, name];
    setCategories(updated);
    saveCategories(updated);
    dispatch({ type: 'SET_FIELD', field: 'Category', value: name });
    setNewCatName('');
    setShowNewCat(false);
    toast.success(`Category "${name}" created`);
  };

  const handleSave = async () => {
    if (!form.ProductName) { toast.error('Product Name is required'); return; }
    const finalSKU  = form.SKU || generateSKU(form.Category || 'Other');
    const finalForm = { ...form, SKU: finalSKU };
    setSaving(true);
    try {
      if (editing) {
        await updateProduct(finalForm);
        setProducts(prev => prev.map(p => p.ProductID === finalForm.ProductID ? finalForm : p));
        toast.success('Product updated');
      } else {
        const prod = { ...finalForm, ProductID: finalForm.ProductID || generateProductId() };
        await addProduct(prod);
        setProducts(prev => [...prev, prod]);
        if (+prod.CurrentStock > 0) {
          await addStockMovement({
            MovementID: `MOV-${Date.now()}`,
            Date: today(),
            SKU: prod.SKU,
            Action: 'Product Added',
            Quantity: prod.CurrentStock,
            User: user?.name,
            Remarks: `New product: ${prod.ProductName}`,
          });
        }
        toast.success('Product added');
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
      await deleteProduct(confirm.ProductID);
      setProducts(prev => prev.filter(p => p.ProductID !== confirm.ProductID));
      toast.success('Product deleted');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setConfirm(null);
    }
  };

  const existingSKUs = products
    .filter(p => p.SKU && p.ProductID !== form.ProductID)
    .map(p => p.SKU);

  const columns = [
    { key: 'ProductID',    label: 'ID',     width: 120 },
    { key: 'SKU',          label: 'SKU',    render: v => (
      <span className="font-mono text-xs bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded font-semibold">{v || '—'}</span>
    )},
    { key: 'ProductName',  label: 'Product', render: (v, row) => (
      <div>
        <p className="font-semibold text-gray-800 dark:text-white">{v}</p>
        {row.Brand && <p className="text-xs text-gray-400">{row.Brand}</p>}
      </div>
    )},
    { key: 'Category',     label: 'Category' },
    { key: 'Unit',         label: 'Unit',    width: 70 },
    { key: 'CostPrice',    label: 'Cost',    render: v => formatCurrency(v) },
    { key: 'SellingPrice', label: 'MRP',     render: v => formatCurrency(v) },
    { key: 'CurrentStock', label: 'Stock',   render: (v, row) => (
      <div className="flex items-center gap-1">
        {+v <= +(row.ReorderLevel||5) && <AlertTriangle size={12} className="text-red-400" />}
        <span className={+v <= +(row.ReorderLevel||5) ? 'font-bold text-red-500' : 'font-semibold'}>{v || 0}</span>
      </div>
    )},
    { key: 'WarehouseLocation', label: 'Location', render: v => v || '—' },
    { key: 'Status',       label: 'Status',  render: v => <StatusBadge status={v} /> },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="page-subtitle">
            {products.length} total
            {lowStock.length > 0 && <span className="text-orange-500 ml-2">· {lowStock.length} low stock</span>}
            {outOfStock.length > 0 && <span className="text-red-500 ml-2">· {outOfStock.length} out of stock</span>}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select value={catFilter} onChange={e => setCatFilter(e.target.value)} className="form-select w-44">
            <option value="">All Categories</option>
            {categories.map(c => <option key={c}>{c}</option>)}
          </select>
          {can('products') && (
            <button onClick={openAdd} className="btn btn-primary">
              <Plus size={16} /> Add Product
            </button>
          )}
        </div>
      </div>

      {/* KPI summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Products',  value: products.length,   color: 'text-gray-900 dark:text-white' },
          { label: 'Active SKUs',     value: products.filter(p => p.Status === 'Active').length, color: 'text-green-500' },
          { label: 'Low Stock',       value: lowStock.length,   color: 'text-orange-500' },
          { label: 'Out of Stock',    value: outOfStock.length, color: 'text-red-500' },
        ].map(s => (
          <div key={s.label} className="kpi-card cursor-pointer" onClick={() => {
            if (s.label === 'Low Stock') setCatFilter('');
          }}>
            <p className={`text-2xl font-black font-heading ${s.color}`}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {lowStock.length > 0 && (
        <div className="mb-4 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl flex items-center gap-3">
          <AlertTriangle size={18} className="text-amber-500 flex-shrink-0" />
          <p className="text-sm text-amber-700 dark:text-amber-400">
            <strong>{lowStock.length} products</strong> are below reorder level: {lowStock.slice(0,4).map(p => p.ProductName).join(', ')}{lowStock.length > 4 ? '…' : ''}
          </p>
        </div>
      )}

      <div className="card">
        <div className="card-body">
          <DataTable
            columns={columns}
            data={filtered}
            searchFields={['ProductName', 'SKU', 'Category', 'Brand']}
            loading={loading.products}
            emptyMessage="No products found"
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
                <div className="w-8 h-8 rounded-lg bg-brand-red/10 flex items-center justify-center">
                  <Package size={16} className="text-brand-red" />
                </div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {editing ? 'Edit Product' : 'Add New Product'}
                </h2>
              </div>
              <button onClick={() => setModal(false)} className="btn btn-ghost btn-icon"><X size={18} /></button>
            </div>

            <div className="modal-body space-y-4">

              {/* Product Name */}
              <div>
                <label className="form-label">Product Name <span className="text-brand-red">*</span></label>
                <input
                  name="ProductName"
                  className="form-input"
                  value={form.ProductName}
                  onChange={handleChange}
                  placeholder="e.g. CRAZiNOS Robotics Kit v2"
                  autoFocus
                />
              </div>

              {/* SKU section */}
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
                    placeholder="e.g. CRZ-ROBO-001 (blank = auto on save)" />
                )}
                {skuMode === SKU_MODE.AUTO && (
                  <div className="flex gap-2 items-center">
                    <input className="form-input flex-1 bg-gray-50 dark:bg-gray-800 cursor-not-allowed" value={form.SKU} readOnly />
                    <button type="button" onClick={regenSKU} className="btn btn-outline btn-sm"><Wand2 size={13}/> Re-roll</button>
                  </div>
                )}
              </div>

              {/* Category + Brand */}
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
                  <label className="form-label">Brand</label>
                  <input name="Brand" className="form-input" value={form.Brand} onChange={handleChange} placeholder="CRAZiNOS" />
                </div>
              </div>

              {/* Unit + Location */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Unit</label>
                  <select className="form-select" value={form.Unit}
                    onChange={e => dispatch({ type: 'SET_FIELD', field: 'Unit', value: e.target.value })}>
                    {UNITS.map(u => <option key={u}>{u}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Warehouse Location</label>
                  <input name="WarehouseLocation" className="form-input" value={form.WarehouseLocation}
                    onChange={handleChange} placeholder="A-01-01" />
                </div>
              </div>

              {/* Pricing */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Cost Price (₹)</label>
                  <input name="CostPrice" type="number" className="form-input" value={form.CostPrice}
                    onChange={handleChange} placeholder="0.00" />
                </div>
                <div>
                  <label className="form-label">Selling Price (₹)</label>
                  <input name="SellingPrice" type="number" className="form-input" value={form.SellingPrice}
                    onChange={handleChange} placeholder="0.00" />
                </div>
                <div>
                  <label className="form-label">Current Stock</label>
                  <input name="CurrentStock" type="number" className="form-input" value={form.CurrentStock}
                    onChange={handleChange} />
                </div>
                <div>
                  <label className="form-label">Reorder Level</label>
                  <input name="ReorderLevel" type="number" className="form-input" value={form.ReorderLevel}
                    onChange={handleChange} />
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
                {saving ? 'Saving…' : editing ? 'Update Product' : 'Add Product'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!confirm}
        title="Delete Product"
        message={`Delete "${confirm?.ProductName}"? This cannot be undone.`}
        onConfirm={confirmDelete}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
