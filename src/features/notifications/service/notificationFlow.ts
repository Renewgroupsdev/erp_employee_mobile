import { PushService } from '../../../core/push/pushService';
import { getAccess } from '../../../core/access/accessStore';
import { navigationRef, NavigationService } from '../../../navigation/navigationRef';
import { Routes } from '../../../navigation/routes';
import { setApprovals } from '../../approvals/model/approvalsStore';
import { ApprovalsService } from '../../approvals/service/approvalsService';
import { CallFlow } from '../../callOutcome/service/callFlow';
import { ChatEvents } from '../../chat/service/chatEvents';
import { chatPermissions } from '../../chat/service/chatService';
import { NotificationInfo, parsePushData, targetOf } from '../model/notificationTarget';
import { NotificationsService } from './notificationsService';

const screenOf = (info: NotificationInfo) => targetOf(info, getAccess(), chatPermissions(getAccess()));

/** The tapped notification, until the app can open its screen (after Splash, Login, or the answer of an open call) */
let pending: NotificationInfo | null = null;

/** CENTRAL NOTIFICATION FLOW: everything that happens when a notification arrives or is opened. */
export const NotificationFlow = {
  /** App open: false when the user is already looking at the chat of this message */
  shouldShow: (info: NotificationInfo): boolean => !(info.chat && ChatEvents.isOpen(info.chat.thread)),

  /** Reloads what the notification changed: chats, or the bell badge (and the approval counts for an approval). Never throws. */
  async refresh(info: NotificationInfo): Promise<void> {
    if (info.flag === 'chat') {
      ChatEvents.newMessage(); // chat messages are not in the notifications list
      return;
    }
    const jobs: Promise<unknown>[] = [NotificationsService.load({ perPage: 50 })];
    if (screenOf(info).route === Routes.Approvals) {
      jobs.push(ApprovalsService.list({ perPage: 100 }).then(page => setApprovals(page.items)));
    }
    await Promise.all(jobs.map(j => j.catch(() => undefined)));
  },

  /** Was the app started by tapping a notification? Its screen is opened by enterApp(). */
  async startedByTap(): Promise<boolean> {
    const tap = await PushService.takeInitialTap();
    if (tap) {
      pending = parsePushData(tap.data);
    }
    return pending !== null;
  },

  /**
   * Leaves Splash / Login. Normally: the dashboard.
   * A call has no answer yet: only the Call outcome screen.
   * Started by a notification tap: its screen directly, with the dashboard under it (Back opens the dashboard).
   */
  async enterApp(): Promise<void> {
    await NotificationFlow.startedByTap();
    if (await CallFlow.restore()) {
      NavigationService.resetOver(Routes.MainTabs, Routes.CallOutcome);
      PushService.uncover();
      return; // a tapped notification waits: openWaiting()
    }
    CallFlow.sendUnsent();
    const info = pending;
    pending = null;
    if (!info) {
      NavigationService.reset(Routes.MainTabs);
      return;
    }
    const target = screenOf(info);
    NavigationService.resetOver(Routes.MainTabs, target.route, { ...target.params, instant: true });
    NotificationFlow.afterOpen(info);
  },

  /** Does it open another screen than the Notifications screen? */
  hasScreen: (info: NotificationInfo): boolean => screenOf(info).route !== Routes.Notifications,

  /** Opens the right screen. instant = without the slide animation (push taps). */
  open(info: NotificationInfo, instant = false) {
    const target = screenOf(info);
    if (target.route === Routes.Notifications) {
      NavigationService.navigate(Routes.Notifications, { instant });
    } else if (navigationRef.getCurrentRoute()?.name === Routes.Notifications) {
      // Replace the Notifications screen, so Back goes to the dashboard (not back to the list)
      NavigationService.replace(target.route, { ...target.params, instant });
    } else {
      NavigationService.navigate(target.route, { ...target.params, instant });
    }
  },

  /** The user tapped a push notification while the app was running: open its screen. Back returns to where the user was. */
  openFromPush(info: NotificationInfo) {
    if (CallFlow.current()) {
      pending = info; // the call must be answered first
      PushService.uncover();
      return;
    }
    const before = navigationRef.getCurrentRoute()?.key;
    NotificationFlow.open(info, true);
    if (navigationRef.getCurrentRoute()?.key === before) {
      PushService.uncover(); // already on that screen; a new screen uncovers itself when shown (AppNavigator)
    }
    NotificationFlow.afterOpen(info);
  },

  /** The call was answered: opens the notification that was tapped in the meantime */
  openWaiting() {
    const info = pending;
    pending = null;
    if (info) {
      NotificationFlow.openFromPush(info);
    }
  },

  /** Marks the opened notification as read and reloads the data. Never throws. */
  async afterOpen(info: NotificationInfo): Promise<void> {
    if (info.notificationId) {
      await NotificationsService.markRead(info.notificationId).catch(() => undefined);
    }
    await NotificationFlow.refresh(info);
  },
};
