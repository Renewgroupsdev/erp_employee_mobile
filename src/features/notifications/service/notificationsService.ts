import { apiList, apiPatch, apiPost, ENDPOINTS, ListQuery, Page } from '../../../core/api';
import { ManagerNotification } from '../../dashboard/model/dashboard.types';
import { markAllNotificationsRead, markNotificationRead, setNotifications } from '../model/notificationsStore';

/**
 * NOTIFICATIONS DATA LAYER (all roles, own notifications).
 * Contract: docs/API_COMPLETE_GUIDE.md -> "Notifications".
 * true  = nothing is fetched (the store keeps what the dashboard put in it)
 * false = real API; load() fills the shared store so the bell badge and the screen agree
 */
const USE_MOCK = true;

export const NotificationsService = {
  async load(query?: ListQuery, signal?: AbortSignal): Promise<Page<ManagerNotification> | null> {
    if (USE_MOCK) {
      return null;
    }
    const page = await apiList<ManagerNotification>(ENDPOINTS.NOTIFICATIONS, query, { signal });
    setNotifications(page.items);
    return page;
  },

  async markRead(id: string): Promise<void> {
    if (!USE_MOCK) {
      await apiPatch(ENDPOINTS.notificationRead(id));
    }
    markNotificationRead(id);
  },

  async markAllRead(): Promise<void> {
    if (!USE_MOCK) {
      await apiPost(ENDPOINTS.NOTIFICATIONS_READ_ALL);
    }
    markAllNotificationsRead();
  },
};
