import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// ─── ID Generators ────────────────────────────────────────────
export function generateId(prefix) {
  const ts  = Date.now().toString(36).toUpperCase();
  const rnd = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `${prefix}-${ts}${rnd}`;
}

export function generateProductId() { return generateId('PRD'); }
export function generateVendorId()  { return generateId('VND'); }
export function generatePONumber()  { return generateId('PO');  }
export function generateInboundId() { return generateId('INB'); }
export function generateOutboundId(){ return generateId('OUT'); }
export function generateSONumber()  { return generateId('SO');  }
export function generateMaterialId(){ return generateId('MAT'); }
export function generateUserId()    { return generateId('USR'); }
export function generateMovementId(){ return generateId('MOV'); }

// ─── SKU Generators ──────────────────────────────────────────
const SKU_CATEGORIES = {
  'Robotics':     'ROBO',
  'Electronics':  'ELEC',
  'STEM Kit':     'STEM',
  'Sensors':      'SENS',
  'Mechanical':   'MECH',
  'Software':     'SOFT',
  'Packaging':    'PACK',
  'Raw Material': 'RAW',
  'Other':        'MISC',
};

export function generateSKU(category, sequence) {
  const cat = SKU_CATEGORIES[category] || 'MISC';
  const seq = String(sequence || Math.floor(Math.random() * 900) + 100).padStart(3, '0');
  return `CRZ-${cat}-${seq}`;
}

// ─── Formatters ──────────────────────────────────────────────
export function formatCurrency(value, currency = '₹') {
  const num = parseFloat(value) || 0;
  return `${currency}${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  } catch { return dateStr; }
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return dateStr; }
}

export function formatNumber(num) {
  return (parseFloat(num) || 0).toLocaleString('en-IN');
}

export function today() {
  return new Date().toISOString().split('T')[0];
}

export function toISODate(date) {
  return new Date(date).toISOString();
}

// ─── Status helpers ──────────────────────────────────────────
export function getStatusBadgeClass(status) {
  const s = (status || '').toLowerCase();
  if (['active', 'approved', 'completed', 'received', 'dispatched', 'fulfilled'].includes(s)) return 'badge-success';
  if (['pending', 'processing', 'draft', 'picking', 'packing'].includes(s)) return 'badge-warning';
  if (['rejected', 'cancelled', 'failed', 'inactive'].includes(s)) return 'badge-danger';
  if (['partially received', 'partial'].includes(s)) return 'badge-info';
  return 'badge-neutral';
}

// ─── Array helpers ────────────────────────────────────────────
export function groupBy(arr, key) {
  return arr.reduce((acc, item) => {
    const k = item[key] ?? 'Other';
    if (!acc[k]) acc[k] = [];
    acc[k].push(item);
    return acc;
  }, {});
}

export function sortBy(arr, key, dir = 'asc') {
  return [...arr].sort((a, b) => {
    const av = a[key] ?? '';
    const bv = b[key] ?? '';
    const cmp = String(av).localeCompare(String(bv), undefined, { numeric: true });
    return dir === 'asc' ? cmp : -cmp;
  });
}

// ─── CSV / Export ─────────────────────────────────────────────
export function exportToCSV(data, filename) {
  if (!data.length) return;
  const headers = Object.keys(data[0]);
  const csv = [
    headers.join(','),
    ...data.map(row => headers.map(h => `"${(row[h] ?? '').toString().replace(/"/g, '""')}"`).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToJSON(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `${filename}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Search ───────────────────────────────────────────────────
export function searchItems(items, query, fields) {
  if (!query) return items;
  const q = query.toLowerCase();
  return items.filter(item =>
    fields.some(f => String(item[f] ?? '').toLowerCase().includes(q))
  );
}

// ─── Misc ─────────────────────────────────────────────────────
export function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function truncate(str, max = 40) {
  if (!str) return '';
  return str.length > max ? str.slice(0, max) + '…' : str;
}
