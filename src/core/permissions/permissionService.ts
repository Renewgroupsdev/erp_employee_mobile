import { useSyncExternalStore } from 'react';

import { resolveRole, RoleSource } from '../auth/roles';
import {
  getSessionUser,
  subscribeSessionUser,
} from '../../features/login/model/sessionUser';
import { isPermission, Permission } from './permissions';
import { ROLE_PERMISSIONS } from './rolePermissions';

type Listener = () => void;

let backendPermissions: readonly Permission[] | null = null;
const listeners = new Set<Listener>();

const emit = () => listeners.forEach(l => l());
const subscribe = (l: Listener) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export type PermissionSet = ReadonlySet<Permission>;
const NONE: PermissionSet = new Set<Permission>();

/**
 * Permissions for a user.
 *  1. If the backend sent a permission list -> that list.
 *  2. Else the provisional role table (rolePermissions.ts).
 *  3. Unknown role -> none.
 */
export const resolvePermissions = (user?: RoleSource | null): PermissionSet => {
  if (backendPermissions) {
    return new Set(backendPermissions);
  }
  const { known } = resolveRole(user);
  return known ? new Set(ROLE_PERMISSIONS[known] ?? []) : NONE;
};

export const PermissionService = {
  /**
   * Ready for a future backend `permissions` array. Not called yet: the current
   * API sends none. Strings this app does not know are ignored.
   * null = back to the role table.
   */
  setBackendPermissions(list: readonly string[] | null) {
    backendPermissions = list ? list.filter(isPermission) : null;
    emit();
  },

  /** Call on logout / new login so one user's permissions never leak to the next */
  clear() {
    PermissionService.setBackendPermissions(null);
  },
};

/* ---------- Current user's permissions (cached, stable snapshots) ---------- */

let cache: { user: unknown; backend: unknown; value: PermissionSet } | null = null;

const getSnapshot = (): PermissionSet => {
  const user = getSessionUser();
  if (cache && cache.user === user && cache.backend === backendPermissions) {
    return cache.value;
  }
  cache = { user, backend: backendPermissions, value: resolvePermissions(user) };
  return cache.value;
};

const subscribeAll = (l: Listener) => {
  const offUser = subscribeSessionUser(l);
  const offBackend = subscribe(l);
  return () => {
    offUser();
    offBackend();
  };
};

export const getPermissions = getSnapshot;

/** Permissions of the logged-in user (re-renders when they change) */
export const usePermissions = () => useSyncExternalStore(subscribeAll, getSnapshot);

/* ---------- Checks ---------- */

/** true when EVERY listed permission is granted. Empty list = no requirement. */
export const hasAll = (
  granted: PermissionSet,
  required?: readonly string[] | null,
): boolean => !required || required.every(p => granted.has(p as Permission));

/** true when AT LEAST ONE listed permission is granted */
export const hasAny = (granted: PermissionSet, required: readonly string[]): boolean =>
  required.some(p => granted.has(p as Permission));

/** Outside React (ViewModels, services) */
export const can = (permission: Permission) => getSnapshot().has(permission);
export const canAll = (required?: readonly string[] | null) => hasAll(getSnapshot(), required);
export const canAny = (required: readonly string[]) => hasAny(getSnapshot(), required);

/** In components */
export const useCan = (permission: Permission) => usePermissions().has(permission);
export const useCanAll = (required?: readonly string[] | null) =>
  hasAll(usePermissions(), required);
