/**
 * PERMISSION KEYS used by the app UI (screens, tabs, dashboard widgets, actions).
 * Convention: "<area>.<action>".
 *
 * These are CLIENT-SIDE keys for showing / hiding UI. They are NOT confirmed backend
 * permissions. The backend must authorize every request on its own.
 * Add a key here only when a screen / widget / action in the app needs it.
 */
export const PERMISSIONS = [
  'dashboard.view',
  'profile.view',
  'profile.edit',
  'attendance.view',
  'attendance.mark',
  'notifications.view',
  'approvals.view',
  'approvals.review',
  // Business areas shown as dashboard shortcuts (their screens are still to be built)
  'leads.view',
  'followups.view',
  'appointments.view',
  'callcenter.view',
  'stock.view',
  'branch.view',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const PERMISSION_SET: ReadonlySet<string> = new Set(PERMISSIONS);

export const isPermission = (value: unknown): value is Permission =>
  typeof value === 'string' && PERMISSION_SET.has(value);
