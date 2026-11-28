import { useSyncExternalStore } from 'react';

import type { AuthUser } from '../../features/login/model/auth.types';
import {
  getSessionUser,
  subscribeSessionUser,
} from '../../features/login/model/sessionUser';

/**
 * ROLE RESOLUTION: the one place that turns "what the server calls the role"
 * into a role this app knows.
 *
 * Rules
 *  - The role comes from the user object (`role_name`, then `role`). Never from emp_code.
 *  - Role text is normalized ("Branch Manager", "branch_manager", "BRANCH-MANAGER" are equal).
 *  - A role that is not listed in KNOWN_ROLES resolves to `known: null`.
 *    Unknown roles get NO navigation and NO permissions (fail closed).
 *
 * To support a new role: add it to KNOWN_ROLES with the exact normalized name of
 * the server's role_name (see docs/MULTI_ROLE_ARCHITECTURE.md).
 */
export const KNOWN_ROLES = {
  /** server role_name: "Branch Manager" (confirmed in the login / profile response) */
  BRANCH_MANAGER: 'branchmanager',
  /**
   * "Telecaller" / "Tele Caller" / "tele-caller" all normalize to this.
   * ASSUMPTION: the server role name is one of those spellings (not yet confirmed).
   */
  TELECALLER: 'telecaller',
  /**
   * "Admin" / "ADMIN" normalize to this.
   * ASSUMPTION: the server role name is "Admin" (not yet confirmed; "Super Admin" would
   * normalize to 'superadmin' and need its own entry).
   */
  ADMIN: 'admin',
  /**
   * "HR" / "H R" / "hr" normalize to this.
   * ASSUMPTION: the server role name is "HR" (not yet confirmed; "Human Resources" would
   * normalize to 'humanresources' and need its own entry).
   */
  HR: 'hr',
} as const;

export type KnownRole = (typeof KNOWN_ROLES)[keyof typeof KNOWN_ROLES];

/** The only user fields role resolution reads */
export type RoleSource = Pick<AuthUser, 'role_name' | 'role' | 'roles'>;

export interface ResolvedRole {
  /** Role text exactly as the server sent it (null if missing) */
  raw: string | null;
  /** Normalized text, "" if missing */
  key: string;
  /** The matching app role, or null when this app does not support it */
  known: KnownRole | null;
}

/** "Branch Manager" / "branch_manager" / "BRANCH-MANAGER" -> "branchmanager" */
export const normalizeRole = (role?: string | null) =>
  (role ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

const KNOWN_ROLE_VALUES: readonly string[] = Object.values(KNOWN_ROLES);

export const isKnownRole = (key: string): key is KnownRole => KNOWN_ROLE_VALUES.includes(key);

const EMPTY_ROLE: ResolvedRole = { raw: null, key: '', known: null };

const roleEntryName = (entry: unknown): string | null => {
  if (typeof entry === 'string') {
    return entry || null;
  }
  if (entry && typeof entry === 'object') {
    const e = entry as { role_name?: unknown; name?: unknown; role?: unknown };
    const name = e.role_name ?? e.name ?? e.role;
    return typeof name === 'string' && name ? name : null;
  }
  return null;
};

/**
 * Role names the user has, in order: role_name, role, then each entry of `roles`.
 * The FIRST one this app supports wins (navigation uses one role).
 * If none is supported the role is unknown (fail closed), whatever the other fields say.
 */
export const resolveRole = (user?: RoleSource | null): ResolvedRole => {
  const names = [
    user?.role_name,
    user?.role,
    ...(Array.isArray(user?.roles) ? user.roles.map(roleEntryName) : []),
  ].filter((n): n is string => typeof n === 'string' && n.length > 0);

  if (names.length === 0) {
    return EMPTY_ROLE;
  }
  for (const raw of names) {
    const key = normalizeRole(raw);
    if (isKnownRole(key)) {
      return { raw, key, known: key };
    }
  }
  return { raw: names[0], key: normalizeRole(names[0]), known: null };
};

/* ---------- Reactive access to the logged-in user's role ---------- */

// The result is cached per user object, so useSyncExternalStore gets a stable snapshot
let cachedUser: AuthUser | null | undefined;
let cachedRole: ResolvedRole = EMPTY_ROLE;

const getCurrentRoleSnapshot = (): ResolvedRole => {
  const user = getSessionUser();
  if (user !== cachedUser) {
    cachedUser = user;
    cachedRole = resolveRole(user);
  }
  return cachedRole;
};

/** Role of the logged-in user (outside React) */
export const getCurrentRole = getCurrentRoleSnapshot;

/** Role of the logged-in user (re-renders when the session user changes) */
export const useCurrentRole = () =>
  useSyncExternalStore(subscribeSessionUser, getCurrentRoleSnapshot);
