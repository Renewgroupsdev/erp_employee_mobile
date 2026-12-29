import React, { memo } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import useAppTheme from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { BellIcon, ChevronRightIcon } from '../../../../shared/icons/Icons';
import { ManagerNotification } from '../../../dashboard/model/dashboard.types';
import { parseRow } from '../../model/notificationTarget';
import { NotificationFlow } from '../../service/notificationFlow';

interface Props {
  notifications: ManagerNotification[];
  unreadCount: number;
  onPressItem: (id: string) => void;
  onMarkAllRead: () => void;
  /** Fill the parent (full screen) instead of capping the height (bottom sheet) */
  fill?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
}

const NotificationList = ({
  notifications,
  unreadCount,
  onPressItem,
  onMarkAllRead,
  fill = false,
  refreshing = false,
  onRefresh,
}: Props) => {
  const colors = useAppTheme();
  const styles = useThemedStyles(makeStyles);

  if (notifications.length === 0) {
    return (
      <ScrollView
        style={fill ? styles.fill : undefined}
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined}
      >
        <Text style={styles.empty}>You’re all caught up.</Text>
      </ScrollView>
    );
  }

  return (
    <View style={fill && styles.fill}>
      {unreadCount > 0 && (
        <Pressable onPress={onMarkAllRead} accessibilityRole="button" style={styles.markAll}>
          <Text style={styles.markAllText}>Mark all as read</Text>
        </Pressable>
      )}

      <ScrollView
        style={fill ? styles.fill : styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined}
      >
        {notifications.map(n => (
          <Pressable
            key={n.id}
            onPress={() => onPressItem(n.id)}
            accessibilityRole="button"
            accessibilityLabel={`${n.read ? '' : 'Unread. '}${n.title}. ${n.body}`}
            style={[styles.item, !n.read && styles.itemUnread]}
          >
            <View style={styles.iconTile}>
              <BellIcon color={colors.primarySoftText} size={18} strokeWidth={2} />
            </View>
            <View style={styles.texts}>
              <Text style={styles.title}>{n.title}</Text>
              <Text style={styles.body}>{n.body}</Text>
              <Text style={styles.time}>{n.time}</Text>
            </View>
            {!n.read && <View style={styles.dot} />}
            {NotificationFlow.hasScreen(parseRow(n)) && (
              <ChevronRightIcon color={colors.textSecondary} size={16} strokeWidth={2.2} />
            )}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    empty: { fontSize: 15, color: c.textSecondary, paddingVertical: 24, textAlign: 'center' },
    markAll: { alignSelf: 'flex-end', minHeight: 36, justifyContent: 'center' },
    markAllText: { fontSize: 14, fontWeight: '600', color: c.link },
    list: { maxHeight: 420 },
    fill: { flex: 1 },
    item: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      padding: 12,
      borderRadius: 14,
      marginBottom: 6,
    },
    itemUnread: { backgroundColor: c.inputBackground },
    iconTile: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    texts: { flex: 1, gap: 2 },
    title: { fontSize: 14, fontWeight: '600', color: c.text },
    body: { fontSize: 13, color: c.textSecondary },
    time: { fontSize: 12, color: c.placeholder, marginTop: 2 },
    dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.buttonBackground, marginTop: 6 },
  });

export default memo(NotificationList);
