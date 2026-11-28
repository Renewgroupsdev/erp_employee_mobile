import { KNOWN_ROLES, KnownRole } from '../auth/roles';
import { Permission } from './permissions';

/**
 * ================================================================
 *  PROVISIONAL UI CONFIGURATION  (not backend security)
 * ================================================================
 * Which UI each known role may see. This exists only because the backend
 * does not send a permissions list today (login / profile responses carry
 * `role_name` only). When the backend sends permissions, call
 * PermissionService.setBackendPermissions(list): they replace this table.
 *
 * Only roles listed here get any permission. A role missing from this table
 * (or an unknown role) gets none.
 *
 * Branch Manager: exactly the features that exist in the app today.
 */
export const ROLE_PERMISSIONS: Record<KnownRole, readonly Permission[]> = {
  [KNOWN_ROLES.BRANCH_MANAGER]: [
    'dashboard.view',
    'profile.view',
    'profile.edit',
    'attendance.view',
    'attendance.mark',
    'notifications.view',
    'approvals.view',
    'approvals.review',
    // Business shortcuts: everything a branch manager oversees
    'leads.view',
    'followups.view',
    'appointments.view',
    'callcenter.view',
    'stock.view',
    'branch.view',
  ],

  /** Admin: the same access as the Branch Manager for now (edit this list to change it) */
  [KNOWN_ROLES.ADMIN]: [
    'dashboard.view',
    'profile.view',
    'profile.edit',
    'attendance.view',
    'attendance.mark',
    'notifications.view',
    'approvals.view',
    'approvals.review',
    'leads.view',
    'followups.view',
    'appointments.view',
    'callcenter.view',
    'stock.view',
    'branch.view',
  ],

  /** HR: dashboard ("My work" only), own profile, own attendance, notifications */
  [KNOWN_ROLES.HR]: [
    'dashboard.view',
    'profile.view',
    'profile.edit',
    'attendance.view',
    'attendance.mark',
    'notifications.view',
  ],

  /**
   * Telecaller: dashboard, own profile, own attendance, notifications, and the call work
   * (leads, follow-ups, appointments, call center). No approvals, no stock, no branch.
   */
  [KNOWN_ROLES.TELECALLER]: [
    'dashboard.view',
    'profile.view',
    'profile.edit',
    'attendance.view',
    'attendance.mark',
    'notifications.view',
    'leads.view',
    'followups.view',
    'appointments.view',
    'callcenter.view',
  ],
};
