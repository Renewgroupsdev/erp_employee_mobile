import { useEffect } from 'react';

import { PushService } from '../../../core/push/pushService';
import { parsePushData } from '../model/notificationTarget';
import { NotificationFlow } from '../service/notificationFlow';

/** Connects Firebase to the central notification flow. Mounted once for the whole logged-in app (MainTabNavigator). */
export const usePushNotifications = () => {
  useEffect(() => {
    PushService.requestPermission().catch(() => undefined);
    NotificationFlow.refresh({ flag: 'notification' }); // bell badge right after login
    const stopForeground = PushService.showInForeground(
      data => NotificationFlow.shouldShow(parsePushData(data)),
      data => NotificationFlow.refresh(parsePushData(data)),
    );
    const stopOpened = PushService.onOpened(data => NotificationFlow.openFromPush(parsePushData(data)));
    return () => {
      stopForeground();
      stopOpened();
    };
  }, []);
};
