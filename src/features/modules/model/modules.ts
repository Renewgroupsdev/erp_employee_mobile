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
import { accessAllows, AccessData, getAccess, ServerMenuItem } from '../../../core/access/accessStore';
import type { RoleGroup } from '../../dashboard/model/roles';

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
  route?: 'Leads' | 'FollowUps' | 'Appointments' | 'Customers' | 'HRManagement' | 'Franchise' | 'Branch' | 'CallCenter';
  /** Sub menu items: the drawer shows them under this item, each opens its own ModuleScreen */
  children?: readonly ModuleConfig[];
  /** Only these role groups see the menu item (no list = everyone) */
  roles?: readonly RoleGroup[];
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
    roles: ['admin', 'manager', 'telecaller'],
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
    roles: ['admin', 'manager', 'telecaller'],
    route: 'CallCenter',
    label: 'TeleCaller',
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
    roles: ['admin', 'manager', 'staff'],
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
    roles: ['admin', 'manager', 'staff'],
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
    key: 'hrManagement',
    roles: ['admin', 'hr'],
    route: 'HRManagement',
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
    roles: ['admin'],
    route: 'Franchise',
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
    roles: ['admin', 'manager'],
    route: 'Branch',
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
];

/* ---------------- menu sent by the server (any role) ---------------- */

const KNOWN_ROUTES: readonly string[] = ['Leads', 'FollowUps', 'Appointments', 'Customers', 'HRManagement', 'Franchise', 'Branch', 'CallCenter'];
const TINTS: readonly string[] = ['primary', 'blue', 'orange', 'purple', 'green', 'pink'];

const fromServer = (m: ServerMenuItem, access: AccessData): ModuleConfig => {
  const kids = (m.children ?? []).filter(c => accessAllows(access, c.permission)).map(c => fromServer(c, access));
  return {
    key: m.key,
    label: m.label,
    icon: m.icon ?? 'grid',
    tint: (TINTS.includes(m.tint ?? '') ? m.tint : 'primary') as ModuleTint,
    description: m.description ?? '',
    stats: [],
    listTitle: m.label,
    endpoint: m.endpoint,
    // a route the app has opens that screen; anything else opens the generic module screen
    route: KNOWN_ROUTES.includes(m.route ?? '') ? (m.route as ModuleConfig['route']) : undefined,
    children: kids.length ? kids : undefined,
  };
};

/** The drawer items the server sent for this user (null = the server sent no menu) */
export const serverModules = (access: AccessData | null): readonly ModuleConfig[] | null =>
  access && access.menu.length > 0
    ? access.menu.filter(m => accessAllows(access, m.permission)).map(m => fromServer(m, access))
    : null;

/** Finds a module or a sub menu item by key (server menu first, built-in list when none was sent) */
export const getModule = (key: string): ModuleConfig | undefined => {
  for (const m of serverModules(getAccess()) ?? MODULES) {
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
