import { PermissionsAndroid, Platform } from 'react-native';
import {
  getInitialNotification,
  getMessaging,
  getToken,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  RemoteMessage,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';

import NativePushNotification from '../security/specs/NativePushNotification';

/**
 * PUSH NOTIFICATIONS (Firebase Cloud Messaging). Android only: iOS has no Firebase setup yet.
 * App closed or in the background: Android shows the notification by itself.
 * App open: Android shows nothing, so `showInForeground` posts the system notification.
 */
const supported = Platform.OS === 'android';

/** Custom data of a push message (the flags the server sends with it) */
export type PushData = Record<string, unknown> | undefined;

/** Firebase can report one tap twice (as an event, and again as the initial notification after a new login) */
const handledTaps = new Set<string>();

/** False for no message, or a tap that was already handled */
const isNewTap = (m: RemoteMessage | null): m is RemoteMessage => {
  if (!m || (m.messageId && handledTaps.has(m.messageId))) {
    return false;
  }
  if (m.messageId) {
    handledTaps.add(m.messageId);
  }
  return true;
};

export const PushService = {
  /** Must run in index.js, before the app is registered */
  registerBackgroundHandler() {
    if (supported) {
      setBackgroundMessageHandler(getMessaging(), async () => undefined);
    }
  },

  /** Android 13+ asks the user once. Older versions allow notifications without asking. */
  async requestPermission(): Promise<boolean> {
    if (!supported) {
      return false;
    }
    if (Number(Platform.Version) < 33) {
      return true;
    }
    const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    return result === PermissionsAndroid.RESULTS.GRANTED;
  },

  /** The address of this phone for push messages. Null on iOS. Can change: also listen with onTokenChange. */
  getDeviceToken: async (): Promise<string | null> => (supported ? getToken(getMessaging()) : null),

  onTokenChange: (listener: (token: string) => void): (() => void) =>
    supported ? onTokenRefresh(getMessaging(), listener) : () => undefined,

  /** App open: shows a push message as a normal system notification (unless shouldShow says no), then calls onReceived. Returns the stop function. */
  showInForeground: (shouldShow: (data: PushData) => boolean, onReceived: (data: PushData) => void): (() => void) =>
    supported
      ? onMessage(getMessaging(), m => {
          const title = m.notification?.title ?? '';
          const body = m.notification?.body ?? '';
          if (m.messageId && (title || body) && shouldShow(m.data)) {
            NativePushNotification?.show(m.messageId, title, body);
          }
          onReceived(m.data);
        })
      : () => undefined,

  /** Call when the screen of a tapped notification is shown: removes the native cover after it is drawn */
  uncover() {
    requestAnimationFrame(() => requestAnimationFrame(() => NativePushNotification?.uncover()));
  },

  /** The notification whose tap started the app. Null = the app was opened normally. Each tap is returned once. */
  async takeInitialTap(): Promise<{ data: PushData } | null> {
    if (!supported) {
      return null;
    }
    const m = await getInitialNotification(getMessaging()).catch(() => null);
    return isNewTap(m) ? { data: m.data } : null;
  },

  /** The user tapped a notification: app was open, in the background, or closed and now started by the tap */
  onOpened(listener: (data: PushData) => void): () => void {
    if (!supported) {
      return () => undefined;
    }
    let active = true;
    const handle = (m: RemoteMessage | null) => {
      if (active && isNewTap(m)) {
        listener(m.data);
      }
    };
    getInitialNotification(getMessaging())
      .then(handle)
      .catch(() => undefined);
    const stop = onNotificationOpenedApp(getMessaging(), handle);
    return () => {
      active = false;
      stop();
    };
  },
};
