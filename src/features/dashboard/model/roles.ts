import { AuthUser } from '../../login/model/auth.types';
import { getSessionUser, useSessionUser } from '../../login/model/sessionUser';

/**
 * ROLE GROUPS
 * Every login role (Branch Manager, Doctor, Telecaller, HR, ...) maps to ONE of these groups.
 * The dashboard widgets, quick actions and drawer menu are filtered by the group.
 * An unknown role falls back to 'staff' (the group with the fewest rights).
 */
export type RoleGroup = 'admin' | 'manager' | 'hr' | 'telecaller' | 'staff';

export const ROLE_LABELS: Record<RoleGroup, string> = {
  admin: 'Admin',
  manager: 'Branch Manager',
  hr: 'HR',
  telecaller: 'Telecaller',
  staff: 'Staff',
};

const roleText = (user: AuthUser | null | undefined): string => {
  const fromList = (user?.roles ?? []).map(r => (typeof r === 'string' ? r : r.role_name ?? r.name ?? r.role ?? ''));
  return [user?.role_name, user?.role, ...fromList].filter(Boolean).join(' ').toLowerCase();
};

/** TEMP preview: force a group for every user. Set to null to use the real login role. */
const FORCE_ROLE: RoleGroup | null = 'admin';

/** Keep this the single place that decides "which group is this role" */
export const resolveRoleGroup = (user: AuthUser | null | undefined): RoleGroup => {
  if (FORCE_ROLE) {
    return FORCE_ROLE;
  }
  const t = roleText(user);
  if (/admin|owner|director|ceo|founder|super/.test(t)) {
    return 'admin';
  }
  if (/\bhr\b|human resource/.test(t)) {
    return 'hr';
  }
  if (/manager|branch head|head/.test(t)) {
    return 'manager';
  }
  if (/tele/.test(t)) {
    return 'telecaller';
  }
  return 'staff';
};

export const getRoleGroup = (): RoleGroup => resolveRoleGroup(getSessionUser());
export const useRoleGroup = (): RoleGroup => resolveRoleGroup(useSessionUser());

/** Can this group see something limited to `roles`? (no list = everyone) */
export const roleAllowed = (roles: readonly RoleGroup[] | undefined, group: RoleGroup) =>
  !roles || roles.includes(group);

/** Which approval types each group may decide */
export const APPROVAL_RIGHTS: Record<RoleGroup, readonly ('leave' | 'bill' | 'product')[]> = {
  admin: ['leave', 'bill', 'product'],
  manager: ['leave', 'bill', 'product'],
  hr: ['leave'],
  telecaller: [],
  staff: [],
};
