/**
 * DRAWER MENU MODULES
 * One entry = one drawer menu item = one screen. Every module opens the SAME reusable
 * ModuleScreen, which draws itself from this config.
 *
 * To add a menu item: add one object here. Nothing else.
 * To connect a module to the server: set `endpoint` (relative to the API base url,
 * `{role_id}` is replaced by the logged-in role id). Expected response:
 *   { success, message, data: { stats?: [{ label, value, caption? }], items?: [ModuleItem] } }
 */
export type ModuleTint = 'primary' | 'blue' | 'orange' | 'purple' | 'green' | 'pink';

export interface ModuleConfig {
  key: string;
  /** Drawer label and screen title */
  label: string;
  /** Key of ICON_REGISTRY (navigation/dynamic/iconRegistry.tsx) */
  icon: string;
  tint: ModuleTint;
  /** One line under the title on the screen */
  description: string;
  /** Stat tiles shown at the top (values come from the API) */
  stats: readonly { key: string; label: string }[];
  /** Title of the list below the tiles */
  listTitle: string;
  /** API path. Not set = not connected yet (the screen shows its empty state). */
  endpoint?: string;
  /** Opens this existing screen instead of the generic ModuleScreen (a root stack route name) */
  route?: 'Leads' | 'FollowUps' | 'Appointments' | 'Customers';
  /** Sub menu items: the drawer shows them under this item, each opens its own ModuleScreen */
  children?: readonly ModuleConfig[];
}

/** What one row of the list looks like (same shape as the dashboard card records) */
export interface ModuleItem {
  id: string | number;
  title: string;
  subtitle?: string;
  value?: string;
  status?: { label: string; tone: 'green' | 'orange' | 'red' | 'blue' | 'gray' };
}

export interface ModuleStat {
  label: string;
  value: string | number;
  caption?: string;
}

/** Home is the dashboard itself, not a ModuleScreen */
export const HOME_KEY = 'home';

export const MODULES: readonly ModuleConfig[] = [
  {
    key: 'leadManagement',
    route: 'Leads',
    label: 'Lead Management',
    icon: 'target',
    tint: 'blue',
    description: 'Track leads from first contact to conversion.',
    stats: [
      { key: 'total', label: 'Total leads' },
      { key: 'new', label: 'New' },
      { key: 'converted', label: 'Converted' },
    ],
    listTitle: 'Recent leads',
    children: [
      {
        key: 'allLeads',
        route: 'Leads',
        label: 'All Leads',
        icon: 'target',
        tint: 'blue',
        description: 'Every lead you can see.',
        stats: [],
        listTitle: 'Leads',
      },
      {
        key: 'followUp',
        route: 'FollowUps',
        label: 'Follow Up',
        icon: 'refresh',
        tint: 'orange',
        description: 'Scheduled follow-ups for your leads.',
        stats: [
          { key: 'today', label: 'Due today' },
          { key: 'overdue', label: 'Overdue' },
          { key: 'done', label: 'Completed' },
        ],
        listTitle: 'Follow-ups',
      },
    ],
  },
  {
    key: 'teleCaller',
    label: 'Tele Caller',
    icon: 'phone',
    tint: 'green',
    description: 'Calls, follow-ups and telecaller performance.',
    stats: [
      { key: 'calls', label: 'Calls today' },
      { key: 'followUps', label: 'Follow-ups' },
      { key: 'missed', label: 'Missed' },
    ],
    listTitle: 'Call activity',
  },
  {
    key: 'appointment',
    route: 'Appointments',
    label: 'Appointment',
    icon: 'calendar',
    tint: 'purple',
    description: 'Bookings, slots and visit status.',
    stats: [
      { key: 'today', label: 'Today' },
      { key: 'upcoming', label: 'Upcoming' },
      { key: 'cancelled', label: 'Cancelled' },
    ],
    listTitle: 'Appointments',
  },
  {
    key: 'customerManagement',
    route: 'Customers',
    label: 'Customer Management',
    icon: 'users',
    tint: 'orange',
    description: 'Customer records, visits and history.',
    stats: [
      { key: 'total', label: 'Customers' },
      { key: 'new', label: 'New this month' },
      { key: 'returning', label: 'Returning' },
    ],
    listTitle: 'Customers',
  },
  {
    key: 'inventory',
    label: 'Inventory',
    icon: 'box',
    tint: 'pink',
    description: 'Stock levels, low stock and expiry.',
    stats: [
      { key: 'value', label: 'Stock value' },
      { key: 'low', label: 'Low stock' },
      { key: 'expiring', label: 'Expiring' },
    ],
    listTitle: 'Stock items',
  },
  {
    key: 'accountManagement',
    label: 'Account Management',
    icon: 'receipt',
    tint: 'green',
    description: 'Income, expenses, bills and payments.',
    stats: [
      { key: 'income', label: 'Income' },
      { key: 'expense', label: 'Expense' },
      { key: 'due', label: 'To collect' },
    ],
    listTitle: 'Transactions',
  },
  {
    key: 'hrManagement',
    label: 'HR Management',
    icon: 'idCard',
    tint: 'purple',
    description: 'Staff, leave and payroll.',
    stats: [
      { key: 'staff', label: 'Staff' },
      { key: 'present', label: 'Present' },
      { key: 'leave', label: 'On leave' },
    ],
    listTitle: 'Staff',
  },
  {
    key: 'franchiseManagement',
    label: 'Franchise Management',
    icon: 'map',
    tint: 'orange',
    description: 'Franchise partners and their performance.',
    stats: [
      { key: 'total', label: 'Franchises' },
      { key: 'active', label: 'Active' },
      { key: 'pending', label: 'Pending' },
    ],
    listTitle: 'Franchises',
  },
  {
    key: 'branchManagement',
    label: 'Branch Management',
    icon: 'building',
    tint: 'primary',
    description: 'Branches, working hours and managers.',
    stats: [
      { key: 'total', label: 'Branches' },
      { key: 'active', label: 'Active' },
      { key: 'staff', label: 'Staff' },
    ],
    listTitle: 'Branches',
  },
  {
    key: 'analysis',
    label: 'Analysis',
    icon: 'chart',
    tint: 'blue',
    description: 'Reports and trends across the business.',
    stats: [
      { key: 'revenue', label: 'Revenue' },
      { key: 'growth', label: 'Growth' },
      { key: 'conversion', label: 'Conversion' },
    ],
    listTitle: 'Reports',
  },
];

/** Finds a module or a sub menu item by key */
export const getModule = (key: string): ModuleConfig | undefined => {
  for (const m of MODULES) {
    if (m.key === key) {
      return m;
    }
    const child = m.children?.find(c => c.key === key);
    if (child) {
      return child;
    }
  }
  return undefined;
};
