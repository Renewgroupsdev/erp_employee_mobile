import { apiList, apiPatch, apiPost, ENDPOINTS, ListQuery, Page } from '../../../core/api';
import { ManagerNotification } from '../../dashboard/model/dashboard.types';
import { markAllNotificationsRead, markNotificationRead, setNotifications } from '../model/notificationsStore';

/**
 * NOTIFICATIONS DATA LAYER (all roles, own notifications).
 * Contract: docs/API_COMPLETE_GUIDE.md -> "Notifications".
 * load() fills the shared store so the bell badge and the screen agree.
 */
export const NotificationsService = {
  async load(query?: ListQuery, signal?: AbortSignal): Promise<Page<ManagerNotification>> {
    const page = await apiList<ManagerNotification>(ENDPOINTS.NOTIFICATIONS, query, { signal });
    setNotifications(page.items);
    return page;
  },

  async markRead(id: string): Promise<void> {
    await apiPatch(ENDPOINTS.notificationRead(id));
    markNotificationRead(id);
  },

  async markAllRead(): Promise<void> {
    await apiPost(ENDPOINTS.NOTIFICATIONS_READ_ALL);
    markAllNotificationsRead();
  },
};
