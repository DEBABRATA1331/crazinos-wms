import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import DataTable from '@/components/shared/DataTable';
import StatusBadge from '@/components/shared/StatusBadge';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { addUser, updateUser, deleteUser } from '@/lib/api';
import { generateUserId } from '@/lib/utils';
import { ROLES } from '@/lib/constants';
import { Plus, Pencil, Trash2, Users, X, Settings as SettingsIcon, Shield } from 'lucide-react';

const EMPTY_USER = {
  UserID: '', Name: '', Email: '', Role: ROLES.WAREHOUSE_OPERATOR, Password: '', Status: 'Active',
};

export default function Settings() {
  const { users, setUsers, toast, loading, darkMode, setDarkMode } = useApp();
  const { isSuperAdmin, user: currentUser } = useAuth();
  const [tab, setTab]           = useState('users');
  const [modal, setModal]       = useState(false);
  const [form, setForm]         = useState(EMPTY_USER);
  const [editing, setEditing]   = useState(null);
  const [saving, setSaving]     = useState(false);
  const [confirm, setConfirm]   = useState(null);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_USER, UserID: generateUserId() });
    setModal(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({ ...EMPTY_USER, ...row });
    setModal(true);
  };

  const handleSave = async () => {
    if (!form.Name || !form.Email) { toast.error('Name and Email required'); return; }
    setSaving(true);
    try {
      if (editing) {
        await updateUser(form);
        setUsers(prev => prev.map(u => u.UserID === form.UserID ? form : u));
        toast.success('User updated');
      } else {
        const u = { ...form, UserID: form.UserID || generateUserId() };
        await addUser(u);
        setUsers(prev => [...prev, u]);
        toast.success('User created');
      }
      setModal(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (confirm.UserID === currentUser?.id) { toast.error("Can't delete your own account"); setConfirm(null); return; }
    try {
      await deleteUser(confirm.UserID);
      setUsers(prev => prev.filter(u => u.UserID !== confirm.UserID));
      toast.success('User deleted');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setConfirm(null);
    }
  };

  const columns = [
    { key: 'UserID',  label: 'User ID', render: v => <span className="font-mono text-xs">{v}</span> },
    { key: 'Name',    label: 'Name',    render: (v, row) => (
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-red to-brand-gold flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
          {v?.[0] || '?'}
        </div>
        <span className="font-semibold">{v}</span>
      </div>
    )},
    { key: 'Email',   label: 'Email' },
    { key: 'Role',    label: 'Role',    render: v => (
      <span className={`badge ${v === ROLES.SUPER_ADMIN ? 'badge-danger' : v === ROLES.WAREHOUSE_MANAGER ? 'badge-info' : 'badge-neutral'}`}>
        {v}
      </span>
    )},
    { key: 'Status',  label: 'Status',  render: v => <StatusBadge status={v} /> },
  ];

  const tabs = [
    { id: 'users', label: 'User Management', icon: <Users size={15} /> },
    { id: 'general', label: 'General Settings', icon: <SettingsIcon size={15} /> },
    { id: 'roles', label: 'Role Permissions', icon: <Shield size={15} /> },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">System configuration and user management</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl w-fit">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              tab === t.id
                ? 'bg-white dark:bg-gray-700 shadow text-gray-900 dark:text-white'
                : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* User Management */}
      {tab === 'users' && (
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-gray-800 dark:text-white">System Users</h3>
            {isSuperAdmin && (
              <button onClick={openAdd} className="btn btn-primary btn-sm">
                <Plus size={14} /> Add User
              </button>
            )}
          </div>
          <div className="card-body">
            <DataTable
              columns={columns}
              data={users}
              searchFields={['Name', 'Email', 'Role']}
              loading={loading.users}
              emptyMessage="No users found"
              actions={isSuperAdmin ? (row) => (
                <div className="flex gap-1">
                  <button onClick={() => openEdit(row)} className="btn btn-ghost btn-sm btn-icon"><Pencil size={14} /></button>
                  <button onClick={() => setConfirm(row)} className="btn btn-ghost btn-sm btn-icon text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
                </div>
              ) : undefined}
            />
          </div>
        </div>
      )}

      {/* General Settings */}
      {tab === 'general' && (
        <div className="space-y-4">
          <div className="card">
            <div className="card-header"><h3 className="font-semibold text-gray-800 dark:text-white">Appearance</h3></div>
            <div className="card-body space-y-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                <div>
                  <p className="font-semibold text-sm text-gray-800 dark:text-white">Dark Mode</p>
                  <p className="text-xs text-gray-400">Toggle dark/light theme</p>
                </div>
                <button
                  onClick={() => setDarkMode(!darkMode)}
                  className={`w-12 h-6 rounded-full transition-colors relative ${darkMode ? 'bg-brand-red' : 'bg-gray-300'}`}
                >
                  <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${darkMode ? 'translate-x-6' : 'translate-x-0.5'}`} />
                </button>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header"><h3 className="font-semibold text-gray-800 dark:text-white">Company Info</h3></div>
            <div className="card-body">
              <div className="grid grid-cols-2 gap-4">
                {[
                  ['Company Name', 'CRAZiNOS'],
                  ['Division', 'STEM Products Division'],
                  ['GAS API Endpoint', '…AKfycbyP…/exec'],
                  ['Database', 'Google Sheets'],
                  ['WMS Version', '1.0.0'],
                  ['Environment', 'Production'],
                ].map(([label, val]) => (
                  <div key={label}>
                    <label className="form-label">{label}</label>
                    <input className="form-input" value={val} readOnly />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Role Permissions */}
      {tab === 'roles' && (
        <div className="card overflow-hidden">
          <div className="card-header"><h3 className="font-semibold text-gray-800 dark:text-white">Role-Based Access Control</h3></div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Feature</th>
                  <th className="text-center">Super Admin</th>
                  <th className="text-center">WH Manager</th>
                  <th className="text-center">WH Operator</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Dashboard',         true,  true,  true  ],
                  ['Products CRUD',     true,  true,  false ],
                  ['SKU Management',    true,  true,  true  ],
                  ['Raw Materials',     true,  true,  false ],
                  ['Vendors',           true,  true,  false ],
                  ['Purchase Orders',   true,  true,  false ],
                  ['Inbound (GRN)',     true,  true,  true  ],
                  ['Outbound',          true,  true,  true  ],
                  ['Inventory',         true,  true,  true  ],
                  ['Warehouse Locations',true, true,  true  ],
                  ['Stock Movements',   true,  true,  true  ],
                  ['Sales Orders',      true,  true,  false ],
                  ['Reports',           true,  true,  false ],
                  ['Notifications',     true,  true,  true  ],
                  ['Settings',          true,  false, false ],
                  ['User Management',   true,  false, false ],
                  ['Approve Actions',   true,  true,  false ],
                  ['Delete Records',    true,  false, false ],
                  ['Export Reports',    true,  true,  false ],
                ].map(([feature, admin, manager, operator]) => (
                  <tr key={feature}>
                    <td className="font-medium">{feature}</td>
                    {[admin, manager, operator].map((has, i) => (
                      <td key={i} className="text-center">
                        {has
                          ? <span className="text-green-500 font-bold text-lg">✓</span>
                          : <span className="text-gray-300 dark:text-gray-600 font-bold text-lg">✗</span>
                        }
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* User Modal */}
      {modal && (
        <div className="modal-overlay">
          <div className="modal-content max-w-md">
            <div className="modal-header">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center">
                  <Users size={16} className="text-indigo-600" />
                </div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {editing ? 'Edit User' : 'Add New User'}
                </h2>
              </div>
              <button onClick={() => setModal(false)} className="btn btn-ghost btn-icon"><X size={18}/></button>
            </div>
            <div className="modal-body space-y-3">
              <div>
                <label className="form-label">Full Name *</label>
                <input className="form-input" value={form.Name} onChange={e => setForm(f => ({ ...f, Name: e.target.value }))} />
              </div>
              <div>
                <label className="form-label">Email *</label>
                <input type="email" className="form-input" value={form.Email} onChange={e => setForm(f => ({ ...f, Email: e.target.value }))} />
              </div>
              <div>
                <label className="form-label">Role</label>
                <select className="form-select" value={form.Role} onChange={e => setForm(f => ({ ...f, Role: e.target.value }))}>
                  {Object.values(ROLES).map(r => <option key={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Password</label>
                <input type="password" className="form-input" value={form.Password} onChange={e => setForm(f => ({ ...f, Password: e.target.value }))} placeholder={editing ? 'Leave blank to keep current' : 'Set password'} />
              </div>
              <div>
                <label className="form-label">Status</label>
                <select className="form-select" value={form.Status} onChange={e => setForm(f => ({ ...f, Status: e.target.value }))}>
                  <option>Active</option><option>Inactive</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setModal(false)} className="btn btn-ghost">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn btn-primary">
                {saving ? 'Saving…' : editing ? 'Update User' : 'Create User'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog isOpen={!!confirm} title="Delete User" message={`Delete user "${confirm?.Name}"?`} onConfirm={confirmDelete} onCancel={() => setConfirm(null)} />
    </div>
  );
}
