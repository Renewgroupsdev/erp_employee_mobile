import { useSyncExternalStore } from 'react';

import { AuthUser } from './auth.types';

/**
 * The logged-in user, exactly as the login API sent it (user object).
 * Set once after login (or restored on app start), read anywhere with useSessionUser().
 */
let user: AuthUser | null = null;
const listeners = new Set<() => void>();

export const setSessionUser = (next: AuthUser | null) => {
  user = next;
  listeners.forEach(l => l());
};

export const getSessionUser = () => user;

export const subscribeSessionUser = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const useSessionUser = () => useSyncExternalStore(subscribeSessionUser, getSessionUser);
