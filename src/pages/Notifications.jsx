import React from 'react';
import { useApp } from '@/contexts/AppContext';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ClipboardList, Package, Bell, CheckCircle } from 'lucide-react';
import { formatDate } from '@/lib/utils';

export default function Notifications() {
  const { products, purchaseOrders, inbound, outbound } = useApp();
  const navigate = useNavigate();

  const alerts = [];

  // Low stock
  products
    .filter(p => +(p.CurrentStock||0) <= +(p.ReorderLevel||5) && +(p.CurrentStock||0) > 0)
    .forEach(p => alerts.push({
      id: `low-${p.ProductID}`,
      type: 'warning',
      icon: <Package size={16} className="text-orange-500" />,
      title: `Low Stock: ${p.ProductName}`,
      message: `SKU ${p.SKU} — only ${p.CurrentStock} units left (reorder level: ${p.ReorderLevel})`,
      action: () => navigate('/inventory'),
      actionLabel: 'View Inventory',
      time: 'Today',
    }));

  // Out of stock
  products
    .filter(p => +(p.CurrentStock||0) === 0)
    .forEach(p => alerts.push({
      id: `oos-${p.ProductID}`,
      type: 'danger',
      icon: <AlertTriangle size={16} className="text-red-500" />,
      title: `Out of Stock: ${p.ProductName}`,
      message: `SKU ${p.SKU} has zero units. Create a purchase order now.`,
      action: () => navigate('/purchase-orders'),
      actionLabel: 'Create PO',
      time: 'Today',
    }));

  // Pending POs
  purchaseOrders
    .filter(p => p.Status === 'Pending')
    .forEach(po => alerts.push({
      id: `po-${po.PONumber}`,
      type: 'info',
      icon: <ClipboardList size={16} className="text-blue-500" />,
      title: `Pending PO: ${po.PONumber}`,
      message: `Purchase order from ${po.Vendor} pending approval — Due: ${formatDate(po.ExpectedDelivery)}`,
      action: () => navigate('/purchase-orders'),
      actionLabel: 'Review PO',
      time: formatDate(po.Date),
    }));

  // Pending inbound
  inbound
    .filter(i => i.Status === 'Pending')
    .forEach(i => alerts.push({
      id: `inb-${i.InboundID}`,
      type: 'info',
      icon: <Package size={16} className="text-teal-500" />,
      title: `Pending GRN: ${i.InboundID}`,
      message: `Goods receipt from ${i.Vendor} awaiting approval`,
      action: () => navigate('/inbound'),
      actionLabel: 'Review GRN',
      time: formatDate(i.ReceivedDate),
    }));

  // Pending dispatch
  outbound
    .filter(o => ['Picking', 'Packing'].includes(o.DispatchStatus))
    .forEach(o => alerts.push({
      id: `out-${o.OutboundID}`,
      type: 'warning',
      icon: <Package size={16} className="text-orange-500" />,
      title: `Dispatch Pending: ${o.OutboundID}`,
      message: `Order for ${o.CustomerName} — Status: ${o.DispatchStatus}`,
      action: () => navigate('/outbound'),
      actionLabel: 'Process Dispatch',
      time: formatDate(o.DispatchDate),
    }));

  const colorMap = {
    danger:  { bg: 'bg-red-50 dark:bg-red-900/20',    border: 'border-red-200 dark:border-red-800',   dot: 'bg-red-500'    },
    warning: { bg: 'bg-amber-50 dark:bg-amber-900/20', border: 'border-amber-200 dark:border-amber-800',dot: 'bg-amber-500'  },
    info:    { bg: 'bg-blue-50 dark:bg-blue-900/20',   border: 'border-blue-200 dark:border-blue-800', dot: 'bg-blue-500'   },
    success: { bg: 'bg-green-50 dark:bg-green-900/20', border: 'border-green-200 dark:border-green-800',dot: 'bg-green-500' },
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">{alerts.length} active alerts</p>
        </div>
        <div className="flex items-center gap-2">
          {alerts.length > 0 && (
            <span className="px-3 py-1 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-full text-sm font-semibold">
              {alerts.length} unread
            </span>
          )}
        </div>
      </div>

      {alerts.length === 0 ? (
        <div className="card">
          <div className="card-body text-center py-20">
            <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={32} className="text-green-500" />
            </div>
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-1">All Clear!</h3>
            <p className="text-gray-400 text-sm">No alerts or notifications at the moment</p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map(alert => {
            const style = colorMap[alert.type] || colorMap.info;
            return (
              <div
                key={alert.id}
                className={`${style.bg} ${style.border} border rounded-xl p-4 flex items-start gap-4 animate-fade-in`}
              >
                <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${style.dot}`} />
                <div className="flex items-start gap-3 flex-shrink-0">
                  {alert.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-white text-sm">{alert.title}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">{alert.message}</p>
                  <p className="text-xs text-gray-400 mt-1">{alert.time}</p>
                </div>
                <button
                  onClick={alert.action}
                  className="btn btn-sm btn-outline flex-shrink-0"
                >
                  {alert.actionLabel}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
