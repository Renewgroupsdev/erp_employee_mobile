import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { NavigationService } from '../../../../navigation/navigationRef';
import { Routes } from '../../../../navigation/routes';
import { ICON_REGISTRY } from '../../../../navigation/dynamic/iconRegistry';
import { GridIcon } from '../../../../shared/icons/Icons';
import { cardShadow, getTint, Tint } from '../../../../shared/ui/tint';
import type { DashboardData } from '../../model/dashboard.types';
import { useSourceState } from '../../model/sourceStore';
import { DASHBOARD_STATS_SOURCE } from '../../registry/dataSources';
import { WidgetProps } from '../../types/DashboardTypes';

/** "09:30:00" -> "09:30"; an ISO date-time -> local time; anything else as it came */
const clock = (v: string) => {
  if (/^\d{4}-\d{2}-\d{2}T/.test(v)) {
    return new Date(v).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return /^\d{2}:\d{2}:\d{2}$/.test(v) ? v.slice(0, 5) : v;
};

/** MY_DAY: the signed-in user's own day from the dashboard API (my_day): attendance, plus follow-ups / appointments when the API sends them */
const MyDayWidget = (_props: WidgetProps<'MY_DAY'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const navigation = useNavigation<any>();
  const { data } = useSourceState<DashboardData>(DASHBOARD_STATS_SOURCE);
  const d = data?.myDay;

  type Tile = { key: string; label: string; value: string; tint: Tint; icon: string; onPress: () => void };
  const tiles: Tile[] = [];
  if (d) {
    // Wording only: chosen from the attendance state the API already sent
    const label = !d.marked ? 'Awaiting check-in' : d.checkedOut ? 'Day complete' : 'Checked in at';
    const time = d.checkedOut ? d.checkOut : d.checkIn;
    tiles.push({
      key: 'att',
      label,
      value: d.marked ? (time ? clock(time) : 'Done') : 'Tap to check in',
      tint: d.marked ? 'green' : 'orange',
      icon: 'attendance',
      onPress: () => navigation.navigate('attendance'),
    });
    if (d.followUpsDue !== undefined) {
      tiles.push({ key: 'fu', label: 'Follow-ups due', value: String(d.followUpsDue), tint: 'orange', icon: 'clock', onPress: () => NavigationService.navigate(Routes.FollowUps) });
    }
    if (d.appointmentsToday !== undefined) {
      tiles.push({ key: 'ap', label: 'Appointments', value: String(d.appointmentsToday), tint: 'purple', icon: 'calendar', onPress: () => NavigationService.navigate(Routes.Appointments) });
    }
  }

  if (tiles.length === 0) {
    return null; // nothing from the API yet
  }

  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <Text style={styles.title}>
        {!d?.marked ? 'Ready for a productive day' : d.checkedOut ? 'Well done. Thank you for your effort' : 'Great start. Keep up the momentum'}
      </Text>
      <View style={styles.row}>
        {tiles.map(t => {
          const tint = getTint(colors, t.tint);
          const Icon = ICON_REGISTRY[t.icon] ?? GridIcon;
          return (
            <Pressable key={t.key} onPress={t.onPress} style={[styles.tile, { backgroundColor: tint.tile }]} accessibilityRole="button">
              <View style={[styles.icon, { backgroundColor: tint.fg }]}><Icon color={colors.surface} size={15} /></View>
              <Text style={[styles.value, { color: tint.fg }]} numberOfLines={1} adjustsFontSizeToFit>{t.value}</Text>
              <Text style={styles.label} numberOfLines={1}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: { width: '100%', padding: 14, borderRadius: 20, backgroundColor: c.surface, gap: 10 },
    title: { fontSize: 15, fontWeight: '800', color: c.text },
    row: { flexDirection: 'row', gap: 8 },
    tile: { flex: 1, padding: 10, borderRadius: 14, gap: 4 },
    icon: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
    value: { fontSize: 16, fontWeight: '800', marginTop: 2 },
    label: { fontSize: 10.5, fontWeight: '700', color: c.textSecondary },
  });

export default memo(MyDayWidget);
