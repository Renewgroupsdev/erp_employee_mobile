import { QuickAction } from '../types/DashboardTypes';

/**
 * QUICK ACTION CATALOG: every quick action of the app, defined ONCE.
 * Each one names the permission it needs, and that permission is what makes it
 * visible or gone for a role (see core/permissions/rolePermissions.ts):
 *  - Branch Manager dashboard uses ALL_QUICK_ACTIONS: it sees every action it has permission for,
 *    and a new action added here shows up for it automatically.
 *  - Telecaller dashboard lists only its own actions (pickQuickActions), and even if that list
 *    is edited, an action the role has no permission for stays hidden.
 *
 * To add an action: add it here (with `requires`), give the role(s) the permission, done.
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
    requires: ['leads.view'],
  },
  followUps: {
    key: 'followUps',
    label: 'Follow-ups',
    icon: 'clock',
    tint: 'orange',
    target: { type: 'route', route: 'FollowUps' },
    requires: ['followups.view'],
  },
  appointments: {
    key: 'appointments',
    label: 'Appointments',
    icon: 'calendar',
    tint: 'purple',
    target: { type: 'route', route: 'Appointments' },
    requires: ['appointments.view'],
  },
  callCenter: {
    key: 'callCenter',
    label: 'Call center',
    icon: 'phone',
    tint: 'green',
    target: { type: 'soon' },
    requires: ['callcenter.view'],
  },
  stock: {
    key: 'stock',
    label: 'Stock',
    icon: 'box',
    tint: 'pink',
    target: { type: 'soon' },
    requires: ['stock.view'],
  },
  branch: {
    key: 'branch',
    label: 'Branch',
    icon: 'building',
    tint: 'primary',
    target: { type: 'soon' },
    requires: ['branch.view'],
  },

  /* ---- Shortcuts to screens that already exist ---- */
  approvals: {
    key: 'approvals',
    label: 'Approvals',
    icon: 'check',
    tint: 'green',
    target: { type: 'route', route: 'Approvals' },
    requires: ['approvals.view'],
  },
  attendance: {
    key: 'attendance',
    label: 'Attendance',
    icon: 'attendance',
    tint: 'blue',
    target: { type: 'tab', tab: 'attendance' },
    requires: ['attendance.view'],
  },
  notifications: {
    key: 'notifications',
    label: 'Notifications',
    icon: 'bell',
    tint: 'orange',
    target: { type: 'route', route: 'Notifications' },
    requires: ['notifications.view'],
  },
  profile: {
    key: 'profile',
    label: 'My profile',
    icon: 'user',
    tint: 'purple',
    target: { type: 'tab', tab: 'profile' },
    requires: ['profile.view'],
  },
} as const satisfies Record<string, QuickAction>;

export type QuickActionKey = keyof typeof QUICK_ACTION_CATALOG;

/** Every action, in catalog order (what the Branch Manager dashboard shows, permission permitting) */
export const ALL_QUICK_ACTIONS: readonly QuickAction[] = Object.values(QUICK_ACTION_CATALOG);

/** Some actions, in the order given (for a role that needs only a few) */
export const pickQuickActions = (keys: readonly QuickActionKey[]): readonly QuickAction[] =>
  keys.map(key => QUICK_ACTION_CATALOG[key]);
