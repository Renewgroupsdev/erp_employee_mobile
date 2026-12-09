import { useSyncExternalStore } from 'react';

import { navigationRef, NavigationService } from '../../../navigation/navigationRef';
import { Routes } from '../../../navigation/routes';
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

/** Tap on a notification: open its screen (if it has one). Read state is set by the service after the API call. */
export const openNotification = (id: string) => {
  const target = notifications.find(n => n.id === id);
  if (target?.approvalType) {
    const params = { type: target.approvalType };
    // Replace the Notifications screen, so Back goes to the dashboard (not back to the list)
    if (navigationRef.getCurrentRoute()?.name === Routes.Notifications) {
      NavigationService.replace(Routes.Approvals, params);
    } else {
      NavigationService.navigate(Routes.Approvals, params);
    }
  }
};

export const useNotificationsStore = () => useSyncExternalStore(subscribe, getSnapshot);
