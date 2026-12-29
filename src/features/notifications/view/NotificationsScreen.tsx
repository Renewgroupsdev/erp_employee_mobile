import React, { memo, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListQuery } from '../../../core/api';
import { useApi } from '../../../core/hooks/useApi';
import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { AppAlert } from '../../../shared/alert';
import { parseRow } from '../model/notificationTarget';
import { useNotificationsStore } from '../model/notificationsStore';
import { NotificationFlow } from '../service/notificationFlow';
import { NotificationsService } from '../service/notificationsService';

import NotificationList from './components/NotificationList';

/** Full-screen notifications: loads GET notifications on open, mark read / read-all hit the API. */
const NotificationsScreen = () => {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useAppThemeContext();
  const notifications = useNotificationsStore();
  const unreadCount = notifications.filter(n => !n.read).length;
  const { execute, loading, error } = useApi((signal: AbortSignal, q?: ListQuery) => NotificationsService.load(q, signal));
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => execute({ perPage: 50 }), [execute]);
  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const onPressItem = useCallback((id: string) => {
    const row = notifications.find(n => n.id === id);
    // service updates the store only after the API call succeeds
    NotificationsService.markRead(id).catch(() => undefined);
    const info = row && parseRow(row);
    if (info && NotificationFlow.hasScreen(info)) {
      NotificationFlow.open(info);
    } else if (row) {
      AppAlert.show(row.title, row.body); // nothing to open: the full text
    }
  }, [notifications]);

  const onMarkAllRead = useCallback(() => {
    NotificationsService.markAllRead().catch(() => undefined);
  }, []);

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <View style={styles.body}>
        {loading && notifications.length === 0 ? (
          <ActivityIndicator style={styles.state} color={colors.primary} />
        ) : error && notifications.length === 0 ? (
          <Pressable onPress={load} accessibilityRole="button">
            <Text style={styles.stateText}>{error.message} Tap to retry.</Text>
          </Pressable>
        ) : (
          <NotificationList
            fill
            notifications={notifications}
            unreadCount={unreadCount}
            onPressItem={onPressItem}
            onMarkAllRead={onMarkAllRead}
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.surface },
    body: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
    state: { padding: 24 },
    stateText: { fontSize: 14, color: c.textSecondary, textAlign: 'center', padding: 24 },
  });

export default memo(NotificationsScreen);
