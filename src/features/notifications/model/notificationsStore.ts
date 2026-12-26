import { useSyncExternalStore } from 'react';

import { ManagerNotification } from '../../dashboard/model/dashboard.types';

/**
 * Tiny shared store so the dashboard bell badge and the Notifications screen
 * always show the same data.
 * Holds only server data (filled by NotificationsService.load).
 */
let notifications: ManagerNotification[] = [];
const listeners = new Set<() => void>();

const emit = () => listeners.forEach(l => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const getSnapshot = () => notifications;

export const setNotifications = (next: ManagerNotification[]) => {
  notifications = next;
  emit();
};

export const markNotificationRead = (id: string) =>
  setNotifications(notifications.map(n => (n.id === id ? { ...n, read: true } : n)));

export const markAllNotificationsRead = () =>
  setNotifications(notifications.map(n => ({ ...n, read: true })));

export const useNotificationsStore = () => useSyncExternalStore(subscribe, getSnapshot);
