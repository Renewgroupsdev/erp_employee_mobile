/**
 * DRAWER MENU MODULES
 * One entry = one drawer menu item = one screen. Every module opens the SAME reusable
 * ModuleScreen, which draws itself from this config.
 *
 * The menu comes ONLY from the server (bootstrap `menu`). Each item's `endpoint` is relative
 * to the API base url (`{role_id}` is replaced by the logged-in role id). Expected response:
 *   { success, message, data: { stats?: [{ label, value, caption? }], items?: [ModuleItem] } }
 */
import { kindOf } from '../../inventory/model/inventory';
import { accessAllows, AccessData, getAccess, ServerMenuItem } from '../../../core/access/accessStore';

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
  route?: 'Leads' | 'FollowUps' | 'Appointments' | 'Customers' | 'Treatments' | 'HRManagement' | 'Inventory' | 'Franchise' | 'Branch' | 'CallCenter';
  /** Tab to open on that screen (HR Management sub menu items) */
  tab?: string;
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

/* ---------------- menu sent by the server (any role) ---------------- */

const KNOWN_ROUTES: readonly string[] = ['Leads', 'FollowUps', 'Appointments', 'Customers', 'Treatments', 'HRManagement', 'Inventory', 'Franchise', 'Branch', 'CallCenter'];
const TINTS: readonly string[] = ['primary', 'blue', 'orange', 'purple', 'green', 'pink'];

/** lower-case, letters only: "follow-ups" / "FollowUps" / "follow_ups" all become "followups" */
const norm = (s?: string | null) => (s ?? '').toLowerCase().replace(/[^a-z]/g, '');
const ROUTE_BY_NAME: Record<string, NonNullable<ModuleConfig['route']>> = {
  leads: 'Leads',
  followups: 'FollowUps',
  appointments: 'Appointments',
  customers: 'Customers',
  treatments: 'Treatments',
  treatment: 'Treatments',
  treatmentmanagement: 'Treatments',
  inventory: 'Inventory',
  inventorymanagement: 'Inventory',
  leadmanagement: 'Leads',
  customermanagement: 'Customers',
  franchisemanagement: 'Franchise',
  branchmanagement: 'Branch',
  telecaller: 'CallCenter',
  hrmanagement: 'HRManagement',
  hr: 'HRManagement',
  franchise: 'Franchise',
  franchises: 'Franchise',
  branch: 'Branch',
  branches: 'Branch',
  callcenter: 'CallCenter',
};

/** The app screen for a server menu item: by its route, else its key, else its endpoint */
const routeOf = (m: ServerMenuItem): ModuleConfig['route'] =>
  ROUTE_BY_NAME[norm(m.route)] ?? ROUTE_BY_NAME[norm(m.key)] ?? ROUTE_BY_NAME[norm(m.endpoint?.replace(/^.*\}\/?/, ''))];

/** HR sub menu item -> tab of the HR Management screen (matched on key, endpoint, then label) */
const HR_TAB_WORDS: readonly [string, string][] = [
  ['employee', 'employees'],
  ['attendance', 'attendance'],
  ['leave', 'leave'],
  ['manpower', 'recruitment'],
  ['vacanc', 'recruitment'],
  ['candidate', 'recruitment'],
  ['recruit', 'recruitment'],
  ['payroll', 'payroll'],
  ['payslip', 'payroll'],
  ['appraisal', 'appraisals'],
  ['bonus', 'appraisals'],
  ['task', 'tasks'],
];
const hrTabOf = (m: ServerMenuItem): string | undefined => {
  for (const text of [m.key, m.endpoint?.replace(/^.*hr\//, ''), m.label]) {
    const n = norm(text);
    const hit = HR_TAB_WORDS.find(([word]) => n.includes(word));
    if (hit) {
      return hit[1];
    }
  }
  return undefined;
};

/** TeleCaller sub menu item -> tab of the Call Center screen */
const callTabOf = (m: ServerMenuItem): string | undefined => {
  const n = [m.key, m.endpoint, m.label].map(norm).join(' ');
  if (n.includes('summary') || n.includes('overview')) {
    return 'overview';
  }
  return n.includes('call') || n.includes('log') || n.includes('history') ? 'history' : undefined;
};

/** Sub menu items of a screen with tabs open that screen on the matching tab */
const tabOf = (m: ServerMenuItem, parent?: ModuleConfig['route']): string | undefined =>
  parent === 'HRManagement' ? hrTabOf(m) : parent === 'CallCenter' ? callTabOf(m) : parent === 'Inventory' ? kindOf(m.key, m.endpoint, m.label) : undefined;

/**
 * Is there a screen behind this menu item? Yes when the app knows its route, or it has an API endpoint (generic module screen),
 * or it groups sub items that have one. Items with none of these would only say "Coming soon", so the drawer hides them:
 * build the screen (add its route in ROUTE_BY_NAME / KNOWN_ROUTES) and the item shows up by itself.
 */
const hasScreen = (m: ModuleConfig): boolean => m.key === HOME_KEY || !!m.route || !!m.endpoint || !!m.children?.length;

const fromServer = (m: ServerMenuItem, access: AccessData, parent?: ModuleConfig['route']): ModuleConfig => {
  const own = KNOWN_ROUTES.includes(m.route ?? '') ? (m.route as ModuleConfig['route']) : routeOf(m);
  const tab = tabOf(m, parent);
  const route = own ?? (tab ? parent : undefined);
  const kids = (m.children ?? [])
    .filter(c => accessAllows(access, c.permission))
    .map(c => fromServer(c, access, route))
    .filter(hasScreen);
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
    route,
    tab,
    children: kids.length ? kids : undefined,
  };
};

/** The drawer items the server sent for this user (null = the server sent no menu) */
export const serverModules = (access: AccessData | null): readonly ModuleConfig[] | null =>
  access && access.menu.length > 0
    ? access.menu.filter(m => accessAllows(access, m.permission)).map(m => fromServer(m, access)).filter(hasScreen)
    : null;

/** Finds a module or a sub menu item by key (server menu only) */
export const getModule = (key: string): ModuleConfig | undefined => {
  for (const m of serverModules(getAccess()) ?? []) {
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
