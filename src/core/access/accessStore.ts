import { useSyncExternalStore } from 'react';

/**
 * SERVER DRIVEN ACCESS
 * What the logged-in user may see and do comes from the API (login / bootstrap response):
 *   permissions   ["leads.list", "approvals.approve", "hr.*", "*"]
 *   menu          drawer items (any role, any number of items)
 *   widgets       dashboard widgets, in order
 *   quick_actions the shortcuts of the Quick button
 * No role name is needed: whatever the server sends is what the app shows.
 *
 * When the server sends none of these (older backend), the app falls back to the built-in
 * lists filtered by role group (features/dashboard/model/roles.ts).
 */

export interface ServerMenuItem {
  key: string;
  label: string;
  /** Key of ICON_REGISTRY (unknown = grid icon) */
  icon?: string;
  tint?: string;
  description?: string;
  /** A screen the app already has (e.g. "Leads", "HRManagement"). Not set = generic module screen. */
  route?: string;
  /** API path for the generic module screen ({role_id} is replaced) */
  endpoint?: string;
  /** Hidden unless the user has this permission */
  permission?: string;
  children?: ServerMenuItem[];
}

export interface ServerWidget {
  key?: string;
  /** Widget type known to the app (WIDGET_REGISTRY). Unknown types are skipped. */
  type: string;
  placement?: string;
  permission?: string;
  /** Data source key (defaults to the source of the same widget type) */
  source?: string;
  settings?: Record<string, unknown>;
}

export interface ServerQuickAction {
  key: string;
  label: string;
  icon?: string;
  tint?: string;
  /** Screen route name the app has */
  route?: string;
  /** Bottom tab key */
  tab?: string;
  permission?: string;
}

/** A bottom tab sent by the server. `screen` is a key of the app's screen registry (default = key). */
export interface ServerNavTab {
  key: string;
  screen?: string;
  label?: string;
  icon?: string;
  permission?: string;
}

export interface AccessData {
  /** Bottom tabs in order (empty = app default) */
  nav: ServerNavTab[];
  permissions: string[];
  menu: ServerMenuItem[];
  widgets: ServerWidget[];
  quickActions: ServerQuickAction[];
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
/** Reads a key written either snake_case or camelCase */
const pick = (o: Obj, snake: string, camel: string): unknown => (o[snake] !== undefined ? o[snake] : o[camel]);

const parsePermissions = (v: unknown): string[] => {
  if (!Array.isArray(v)) {
    return [];
  }
  const out = v
    .map(p => (typeof p === 'string' ? p : isObj(p) ? str(p.key) ?? str(p.name) ?? str(p.slug) ?? str(p.permission) : undefined))
    .filter((p): p is string => Boolean(p));
  return Array.from(new Set(out));
};

const parseMenu = (v: unknown): ServerMenuItem[] => {
  if (!Array.isArray(v)) {
    return [];
  }
  const out: ServerMenuItem[] = [];
  v.forEach(raw => {
    if (!isObj(raw)) {
      return;
    }
    const label = str(raw.label) ?? str(raw.title) ?? str(raw.name);
    const key = str(raw.key) ?? str(raw.id) ?? label;
    if (!key || !label) {
      return;
    }
    const children = parseMenu(raw.children ?? raw.items);
    out.push({
      key,
      label,
      icon: str(raw.icon),
      tint: str(raw.tint),
      description: str(raw.description),
      route: str(raw.route) ?? str(raw.screen),
      endpoint: str(raw.endpoint),
      permission: str(raw.permission),
      children: children.length ? children : undefined,
    });
  });
  return out;
};

const parseWidgets = (v: unknown): ServerWidget[] => {
  if (!Array.isArray(v)) {
    return [];
  }
  const out: ServerWidget[] = [];
  v.forEach(raw => {
    if (isObj(raw) && str(raw.type)) {
      out.push({
        key: str(raw.key),
        type: str(raw.type) as string,
        placement: str(raw.placement),
        permission: str(raw.permission),
        source: str(raw.source),
        settings: isObj(raw.settings) ? raw.settings : undefined,
      });
    }
  });
  return out;
};

/** quick_actions of login / bootstrap and of GET dashboard: the same fields */
export const parseQuick = (v: unknown): ServerQuickAction[] => {
  if (!Array.isArray(v)) {
    return [];
  }
  const out: ServerQuickAction[] = [];
  v.forEach(raw => {
    if (!isObj(raw)) {
      return;
    }
    const label = str(raw.label) ?? str(raw.title);
    const key = str(raw.key) ?? label;
    if (key && label) {
      out.push({ key, label, icon: str(raw.icon), tint: str(raw.tint), route: str(raw.route), tab: str(raw.tab), permission: str(raw.permission) });
    }
  });
  return out;
};

/** nav: ["home","profile"] or [{key,screen,label,icon}] or { tabs: [...] } */
const parseNav = (v: unknown): ServerNavTab[] => {
  const list = Array.isArray(v) ? v : isObj(v) && Array.isArray(v.tabs) ? v.tabs : [];
  const out: ServerNavTab[] = [];
  list.forEach(raw => {
    if (typeof raw === 'string' && raw.trim()) {
      out.push({ key: raw.trim() });
    } else if (isObj(raw) && (str(raw.key) ?? str(raw.screen))) {
      out.push({
        key: (str(raw.key) ?? str(raw.screen)) as string,
        screen: str(raw.screen),
        label: str(raw.label) ?? str(raw.title),
        icon: str(raw.icon),
        permission: str(raw.permission),
      });
    }
  });
  return out;
};

/**
 * Reads the access part of a login / bootstrap `data` object (tolerant of snake_case / camelCase).
 * Returns null when the server sent no permissions, menu, widgets or quick actions.
 */
export const normalizeAccess = (source: unknown): AccessData | null => {
  if (!isObj(source)) {
    return null;
  }
  const dash = pick(source, 'dashboard', 'dashboard');
  const widgetsRaw = pick(source, 'widgets', 'widgets') ?? (isObj(dash) ? dash.widgets : undefined);
  const access: AccessData = {
    nav: parseNav(source.nav),
    permissions: parsePermissions(source.permissions),
    menu: parseMenu(source.menu),
    widgets: parseWidgets(widgetsRaw),
    quickActions: parseQuick(pick(source, 'quick_actions', 'quickActions') ?? (isObj(dash) ? pick(dash, 'quick_actions', 'quickActions') : undefined)),
  };
  const any = access.nav.length || access.permissions.length || access.menu.length || access.widgets.length || access.quickActions.length;
  return any ? access : null;
};

/** "hr.*" grants every "hr.x.y"; "*" grants everything */
export const permissionGranted = (granted: readonly string[], needed: string): boolean =>
  granted.some(g => g === '*' || g === needed || (g.endsWith('.*') && needed.startsWith(g.slice(0, -1))));

/**
 * Can this access data do `permission`?
 * No permission asked, or the server sent no permission list = yes (nothing to check against).
 */
export const accessAllows = (access: AccessData | null, permission?: string): boolean =>
  !permission || !access || access.permissions.length === 0 || permissionGranted(access.permissions, permission);

/* ---------------- store ---------------- */

let current: AccessData | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const setAccess = (next: AccessData | null) => {
  current = next;
  emit();
};
export const getAccess = () => current;
export const clearAccess = () => setAccess(null);

export const useAccess = () => useSyncExternalStore(subscribe, getAccess);

/** Hook: does the user have this permission? (true when the server sent no permission list) */
export const useCan = (permission?: string) => accessAllows(useAccess(), permission);

/** true = the server sent a permission list, so the built-in role groups are not used for checks */
export const hasServerPermissions = (access: AccessData | null) => Boolean(access && access.permissions.length > 0);

/**
 * Permission check for a screen part that used to depend on the role group.
 * Server sent permissions -> only they decide. Otherwise -> `legacy` (the built-in role rule).
 */
export const useCanOr = (permission: string, legacy: boolean) => {
  const access = useAccess();
  return hasServerPermissions(access) ? permissionGranted((access as AccessData).permissions, permission) : legacy;
};
