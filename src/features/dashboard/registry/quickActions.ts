import { QuickAction } from '../types/DashboardTypes';

/**
 * QUICK ACTION CATALOG: every quick action of the app, defined ONCE.
 * To add an action: add it here.
 * target 'soon' = the screen is not built yet ("coming soon"); replace it with a tab or route.
 */
export const QUICK_ACTION_CATALOG = {
  /* ---- Business shortcuts (screens still to be built) ---- */
  leads: {
    key: 'leads',
    label: 'Leads',
    icon: 'target',
    tint: 'blue',
    target: { type: 'route', route: 'Leads' },
  },
  followUps: {
    key: 'followUps',
    label: 'Follow-ups',
    icon: 'clock',
    tint: 'orange',
    target: { type: 'route', route: 'FollowUps' },
  },
  appointments: {
    key: 'appointments',
    label: 'Appointments',
    icon: 'calendar',
    tint: 'purple',
    target: { type: 'route', route: 'Appointments' },
  },
  callCenter: {
    key: 'callCenter',
    label: 'Call center',
    icon: 'phone',
    tint: 'green',
    target: { type: 'route', route: 'CallCenter' },
  },
  stock: {
    key: 'stock',
    label: 'Stock',
    icon: 'box',
    tint: 'pink',
    target: { type: 'soon' },
  },
  branch: {
    key: 'branch',
    label: 'Branch',
    icon: 'building',
    tint: 'primary',
    target: { type: 'route', route: 'Branch' },
  },

  customers: {
    key: 'customers',
    label: 'Customers',
    icon: 'users',
    tint: 'orange',
    target: { type: 'route', route: 'Customers' },
  },
  hr: {
    key: 'hr',
    label: 'HR desk',
    icon: 'idCard',
    tint: 'purple',
    target: { type: 'route', route: 'HRManagement' },
  },
  franchise: {
    key: 'franchise',
    label: 'Franchise',
    icon: 'map',
    tint: 'orange',
    target: { type: 'route', route: 'Franchise' },
  },

  /* ---- Shortcuts to screens that already exist ---- */
  approvals: {
    key: 'approvals',
    label: 'Approvals',
    icon: 'check',
    tint: 'green',
    target: { type: 'route', route: 'Approvals' },
  },
  attendance: {
    key: 'attendance',
    label: 'Attendance',
    icon: 'attendance',
    tint: 'blue',
    target: { type: 'tab', tab: 'attendance' },
  },
  notifications: {
    key: 'notifications',
    label: 'Notifications',
    icon: 'bell',
    tint: 'orange',
    target: { type: 'route', route: 'Notifications' },
  },
  profile: {
    key: 'profile',
    label: 'My profile',
    icon: 'user',
    tint: 'purple',
    target: { type: 'tab', tab: 'profile' },
  },
} as const satisfies Record<string, QuickAction>;

export type QuickActionKey = keyof typeof QUICK_ACTION_CATALOG;

/** Every action, in catalog order */
export const ALL_QUICK_ACTIONS: readonly QuickAction[] = Object.values(QUICK_ACTION_CATALOG);

/** Some actions, in the order given (for a role that needs only a few) */
export const pickQuickActions = (keys: readonly QuickActionKey[]): readonly QuickAction[] =>
  keys.map(key => QUICK_ACTION_CATALOG[key]);
