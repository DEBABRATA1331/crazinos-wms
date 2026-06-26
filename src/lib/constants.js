// ─── User Roles ───────────────────────────────────────────────
export const ROLES = {
  SUPER_ADMIN:     'Super Admin',
  WAREHOUSE_MANAGER: 'Warehouse Manager',
  WAREHOUSE_OPERATOR: 'Warehouse Operator',
};

// ─── Permissions ──────────────────────────────────────────────
export const PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: {
    dashboard: true, products: true, sku: true, rawMaterials: true,
    vendors: true, purchaseOrders: true, inbound: true, outbound: true,
    inventory: true, warehouse: true, stockMovements: true,
    salesOrders: true, reports: true, notifications: true,
    settings: true, userManagement: true,
    canEdit: true, canDelete: true, canApprove: true, canExport: true,
  },
  [ROLES.WAREHOUSE_MANAGER]: {
    dashboard: true, products: true, sku: true, rawMaterials: true,
    vendors: true, purchaseOrders: true, inbound: true, outbound: true,
    inventory: true, warehouse: true, stockMovements: true,
    salesOrders: true, reports: true, notifications: true,
    settings: false, userManagement: false,
    canEdit: true, canDelete: false, canApprove: true, canExport: true,
  },
  [ROLES.WAREHOUSE_OPERATOR]: {
    dashboard: true, products: false, sku: true, rawMaterials: false,
    vendors: false, purchaseOrders: false, inbound: true, outbound: true,
    inventory: true, warehouse: true, stockMovements: true,
    salesOrders: false, reports: false, notifications: true,
    settings: false, userManagement: false,
    canEdit: false, canDelete: false, canApprove: false, canExport: false,
  },
};

export function hasPermission(role, permission) {
  return PERMISSIONS[role]?.[permission] ?? false;
}

// ─── Product Categories ───────────────────────────────────────
export const PRODUCT_CATEGORIES = [
  'Robotics', 'Electronics', 'STEM Kit', 'Sensors',
  'Mechanical', 'Software', 'Packaging', 'Raw Material', 'Other',
];

// ─── Units ────────────────────────────────────────────────────
export const UNITS = [
  'Pcs', 'Box', 'Set', 'Kit', 'Kg', 'g', 'L', 'ml', 'Roll', 'Sheet', 'Pair', 'Pack',
];

// ─── PO Statuses ─────────────────────────────────────────────
export const PO_STATUSES = ['Pending', 'Approved', 'Partially Received', 'Completed', 'Cancelled'];

// ─── Inbound Statuses ────────────────────────────────────────
export const INBOUND_STATUSES = ['Pending', 'Received', 'Approved', 'Rejected'];

// ─── Outbound Statuses ───────────────────────────────────────
export const OUTBOUND_STATUSES = ['Draft', 'Picking', 'Packing', 'Dispatched', 'Cancelled'];

// ─── SO Statuses ─────────────────────────────────────────────
export const SO_STATUSES = ['Draft', 'Confirmed', 'Processing', 'Fulfilled', 'Cancelled'];

// ─── Stock Movement Actions ───────────────────────────────────
export const MOVEMENT_ACTIONS = [
  'Product Added', 'Stock Received', 'Stock Issued', 'Stock Adjusted',
  'Stock Damaged', 'Stock Transferred', 'Return Received',
];

// ─── Indian States ────────────────────────────────────────────
export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi', 'Chandigarh', 'Puducherry',
];

// ─── Payment Terms ────────────────────────────────────────────
export const PAYMENT_TERMS = [
  'Immediate', 'Net 7', 'Net 15', 'Net 30', 'Net 45', 'Net 60',
  '50% Advance', '100% Advance', 'COD',
];

// ─── Warehouse Locations ──────────────────────────────────────
export const WAREHOUSES = ['Warehouse A', 'Warehouse B', 'Warehouse C'];
export const RACKS      = ['Rack A', 'Rack B', 'Rack C', 'Rack D', 'Rack E'];
export const SHELVES    = ['Shelf 01', 'Shelf 02', 'Shelf 03', 'Shelf 04', 'Shelf 05'];

// ─── Demo Users (fallback when API unavailable) ───────────────
export const DEMO_USERS = [
  {
    UserID: 'USR-001',
    Name: 'Arun Kumar',
    Role: ROLES.SUPER_ADMIN,
    Email: 'admin@crazinos.com',
    Password: import.meta.env.VITE_ADMIN_PASSWORD || 'Admin@123',
  },
  {
    UserID: 'USR-002',
    Name: 'Priya Singh',
    Role: ROLES.WAREHOUSE_MANAGER,
    Email: 'manager@crazinos.com',
    Password: import.meta.env.VITE_MANAGER_PASSWORD || 'Manager@123',
  },
  {
    UserID: 'USR-003',
    Name: 'Ravi Verma',
    Role: ROLES.WAREHOUSE_OPERATOR,
    Email: 'operator@crazinos.com',
    Password: import.meta.env.VITE_OPERATOR_PASSWORD || 'Operator@123',
  },
];

// ─── Chart Colors ─────────────────────────────────────────────
export const CHART_COLORS = {
  primary:   '#C8102E',
  secondary: '#FFD700',
  success:   '#22C55E',
  info:      '#3B82F6',
  warning:   '#F59E0B',
  purple:    '#8B5CF6',
  teal:      '#14B8A6',
};

export const CHART_PALETTE = [
  '#C8102E', '#FFD700', '#22C55E', '#3B82F6',
  '#8B5CF6', '#F59E0B', '#14B8A6', '#F97316',
];

// ─── Navigation ───────────────────────────────────────────────
export const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { id: 'dashboard',       label: 'Dashboard',        icon: 'LayoutDashboard', path: '/'                },
      { id: 'notifications',   label: 'Notifications',    icon: 'Bell',            path: '/notifications',  badge: true },
    ],
  },
  {
    label: 'Master Data',
    items: [
      { id: 'products',        label: 'Products',         icon: 'Package',         path: '/products',       permission: 'products'     },
      { id: 'sku',             label: 'SKU Management',   icon: 'QrCode',          path: '/sku',            permission: 'sku'          },
      { id: 'rawMaterials',    label: 'Raw Materials',    icon: 'Boxes',           path: '/raw-materials',  permission: 'rawMaterials' },
      { id: 'vendors',         label: 'Vendors',          icon: 'Truck',           path: '/vendors',        permission: 'vendors'      },
    ],
  },
  {
    label: 'Operations',
    items: [
      { id: 'purchaseOrders',  label: 'Purchase Orders',  icon: 'ClipboardList',   path: '/purchase-orders',permission: 'purchaseOrders'},
      { id: 'inbound',         label: 'Inbound (GRN)',    icon: 'PackageCheck',    path: '/inbound',        permission: 'inbound'      },
      { id: 'outbound',        label: 'Outbound',         icon: 'PackageOpen',     path: '/outbound',       permission: 'outbound'     },
      { id: 'salesOrders',     label: 'Sales Orders',     icon: 'ShoppingCart',    path: '/sales-orders',   permission: 'salesOrders'  },
    ],
  },
  {
    label: 'Inventory',
    items: [
      { id: 'inventory',       label: 'Inventory',        icon: 'BarChart3',       path: '/inventory',      permission: 'inventory'    },
      { id: 'warehouse',       label: 'Warehouse Locations',icon: 'Warehouse',     path: '/warehouse',      permission: 'warehouse'    },
      { id: 'stockMovements',  label: 'Stock Movements',  icon: 'ArrowLeftRight',  path: '/stock-movements',permission: 'stockMovements'},
    ],
  },
  {
    label: 'Reports & Config',
    items: [
      { id: 'reports',         label: 'Reports',          icon: 'FileBarChart',    path: '/reports',        permission: 'reports'      },
      { id: 'settings',        label: 'Settings',         icon: 'Settings',        path: '/settings',       permission: 'settings'     },
    ],
  },
];
