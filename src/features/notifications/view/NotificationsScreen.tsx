import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import {
  markAllNotificationsRead,
  openNotification,
  useNotificationsStore,
} from '../model/notificationsStore';

import NotificationList from './components/NotificationList';

/** Full-screen notifications (same list UI that used to be in the bottom sheet). */
const NotificationsScreen = () => {
  const styles = useThemedStyles(makeStyles);
  const notifications = useNotificationsStore();
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <View style={styles.body}>
        <NotificationList
          fill
          notifications={notifications}
          unreadCount={unreadCount}
          onPressItem={openNotification}
          onMarkAllRead={markAllNotificationsRead}
        />
      </View>
    </SafeAreaView>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.surface },
    body: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  });

export default memo(NotificationsScreen);
