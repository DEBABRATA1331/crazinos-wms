import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { exportToCSV } from '@/lib/utils';
import { FileBarChart, Download, FileText, Printer } from 'lucide-react';
import StatusBadge from '@/components/shared/StatusBadge';

const REPORT_TYPES = [
  { id: 'inventory',   label: 'Inventory Report',       desc: 'Current stock levels of all products' },
  { id: 'movements',   label: 'Stock Movement Report',  desc: 'All stock in/out transactions' },
  { id: 'vendor',      label: 'Vendor Report',          desc: 'Vendor details and performance' },
  { id: 'purchase',    label: 'Purchase Report',         desc: 'Purchase orders and amounts' },
  { id: 'sales',       label: 'Sales Report',            desc: 'Sales orders and revenue' },
  { id: 'lowStock',    label: 'Low Stock Report',        desc: 'Products below reorder level' },
  { id: 'deadStock',   label: 'Dead Stock Report',       desc: 'Products with zero stock' },
];

export default function Reports() {
  const { products, stockMovements, vendors, purchaseOrders, salesOrders } = useApp();
  const [selectedReport, setSelectedReport] = useState('inventory');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo]     = useState('');

  const getData = () => {
    switch (selectedReport) {
      case 'inventory':
        return products.map(p => ({
          ProductID: p.ProductID, SKU: p.SKU, ProductName: p.ProductName,
          Category: p.Category, CurrentStock: p.CurrentStock, Unit: p.Unit,
          CostPrice: p.CostPrice, StockValue: (+(p.CostPrice||0) * +(p.CurrentStock||0)).toFixed(2),
          ReorderLevel: p.ReorderLevel, Status: p.Status,
        }));
      case 'movements':
        return stockMovements
          .filter(m => (!dateFrom || m.Date >= dateFrom) && (!dateTo || m.Date <= dateTo))
          .map(m => ({ MovementID: m.MovementID, Date: m.Date, SKU: m.SKU, Action: m.Action, Quantity: m.Quantity, User: m.User, Remarks: m.Remarks }));
      case 'vendor':
        return vendors.map(v => ({
          VendorID: v.VendorID, VendorName: v.VendorName, ContactPerson: v.ContactPerson,
          Mobile: v.Mobile, Email: v.Email, City: v.City, State: v.State, GST: v.GST, PaymentTerms: v.PaymentTerms,
        }));
      case 'purchase':
        return purchaseOrders
          .filter(p => (!dateFrom || p.Date >= dateFrom) && (!dateTo || p.Date <= dateTo))
          .map(p => ({ PONumber: p.PONumber, Vendor: p.Vendor, Date: p.Date, Status: p.Status, TotalAmount: p.TotalAmount }));
      case 'sales':
        return salesOrders
          .filter(s => (!dateFrom || s.Date >= dateFrom) && (!dateTo || s.Date <= dateTo))
          .map(s => ({ SONumber: s.SONumber, CustomerName: s.CustomerName, Date: s.Date, Status: s.Status, TotalAmount: s.TotalAmount }));
      case 'lowStock':
        return products
          .filter(p => +(p.CurrentStock||0) <= +(p.ReorderLevel||5) && +(p.CurrentStock||0) > 0)
          .map(p => ({ SKU: p.SKU, ProductName: p.ProductName, Category: p.Category, CurrentStock: p.CurrentStock, ReorderLevel: p.ReorderLevel, Status: 'LOW STOCK' }));
      case 'deadStock':
        return products
          .filter(p => +(p.CurrentStock||0) === 0)
          .map(p => ({ SKU: p.SKU, ProductName: p.ProductName, Category: p.Category, CurrentStock: 0, Status: 'OUT OF STOCK' }));
      default: return [];
    }
  };

  const data     = getData();
  const columns  = data.length > 0 ? Object.keys(data[0]) : [];
  const reportLabel = REPORT_TYPES.find(r => r.id === selectedReport)?.label || 'Report';

  const handleCSV = () => exportToCSV(data, `crazinos_${selectedReport}_${new Date().toISOString().split('T')[0]}`);

  const handlePrint = () => window.print();

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Generate and export business reports</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Report selector */}
        <div className="lg:col-span-1 space-y-2">
          <p className="form-label uppercase tracking-wide text-xs mb-3">Select Report</p>
          {REPORT_TYPES.map(r => (
            <button
              key={r.id}
              onClick={() => setSelectedReport(r.id)}
              className={`w-full text-left p-3 rounded-xl border transition-all ${
                selectedReport === r.id
                  ? 'bg-brand-red text-white border-brand-red shadow-brand'
                  : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 hover:border-brand-red hover:bg-red-50 dark:hover:bg-red-950/20'
              }`}
            >
              <p className={`font-semibold text-sm ${selectedReport === r.id ? 'text-white' : 'text-gray-800 dark:text-white'}`}>{r.label}</p>
              <p className={`text-xs mt-0.5 ${selectedReport === r.id ? 'text-white/70' : 'text-gray-400'}`}>{r.desc}</p>
            </button>
          ))}
        </div>

        {/* Report panel */}
        <div className="lg:col-span-3">
          <div className="card">
            <div className="card-header">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-brand-red/10 flex items-center justify-center">
                  <FileBarChart size={16} className="text-brand-red" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 dark:text-white">{reportLabel}</h3>
                  <p className="text-xs text-gray-400">{data.length} records</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={handleCSV} className="btn btn-outline btn-sm gap-1.5">
                  <Download size={13} /> CSV
                </button>
                <button onClick={handlePrint} className="btn btn-ghost btn-sm gap-1.5 no-print">
                  <Printer size={13} /> Print
                </button>
              </div>
            </div>

            {/* Date filters for time-based reports */}
            {['movements', 'purchase', 'sales'].includes(selectedReport) && (
              <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-700 flex gap-3 flex-wrap">
                <div>
                  <label className="form-label text-xs">From Date</label>
                  <input type="date" className="form-input text-xs py-1.5" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
                </div>
                <div>
                  <label className="form-label text-xs">To Date</label>
                  <input type="date" className="form-input text-xs py-1.5" value={dateTo} onChange={e => setDateTo(e.target.value)} />
                </div>
              </div>
            )}

            <div className="card-body overflow-x-auto">
              {data.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                  <FileText size={40} className="mx-auto mb-3 opacity-30" />
                  <p>No data for this report</p>
                </div>
              ) : (
                <table className="data-table text-xs">
                  <thead>
                    <tr>
                      {columns.map(c => <th key={c}>{c}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {data.slice(0, 50).map((row, i) => (
                      <tr key={i}>
                        {columns.map(c => (
                          <td key={c}>
                            {c === 'Status' ? <StatusBadge status={row[c]} /> : row[c] ?? '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {data.length > 50 && (
                <div className="mt-3 text-center">
                  <p className="text-xs text-gray-400">Showing first 50 of {data.length} records. <button onClick={handleCSV} className="text-brand-red font-semibold">Export all as CSV</button></p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
