/**
 * DRAWER MENU MODULES
 * One entry = one drawer menu item = one screen. Every module opens the SAME reusable
 * ModuleScreen, which draws itself from this config.
 *
 * The menu comes ONLY from the server (bootstrap `menu`). Each item's `endpoint` is relative
 * to the API base url (`{role_id}` is replaced by the logged-in role id). Expected response:
 *   { success, message, data: { stats?: [{ label, value, caption? }], items?: [ModuleItem] } }
 */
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
  route?: 'Leads' | 'FollowUps' | 'Appointments' | 'Customers' | 'HRManagement' | 'Franchise' | 'Branch' | 'CallCenter';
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
