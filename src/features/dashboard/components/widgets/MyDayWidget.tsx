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
import { MOCK_MY_DAY } from '../../model/dashboardMock';
import { WidgetProps } from '../../types/DashboardTypes';

/** MY_DAY: the signed-in user's own attendance, follow-ups due and appointments today (every role) */
const MyDayWidget = (_props: WidgetProps<'MY_DAY'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const navigation = useNavigation<any>();
  const d = MOCK_MY_DAY;

  const tiles: { key: string; label: string; value: string; tint: Tint; icon: string; onPress: () => void }[] = [
    { key: 'att', label: d.checkedIn ? 'Checked in' : 'Not checked in', value: d.checkedIn ? d.checkInTime : 'Tap to check in', tint: d.checkedIn ? 'green' : 'orange', icon: 'attendance', onPress: () => navigation.navigate('attendance') },
    { key: 'fu', label: 'Follow-ups due', value: String(d.followUpsDue), tint: 'orange', icon: 'clock', onPress: () => NavigationService.navigate(Routes.FollowUps) },
    { key: 'ap', label: 'Appointments', value: String(d.appointmentsToday), tint: 'purple', icon: 'calendar', onPress: () => NavigationService.navigate(Routes.Appointments) },
  ];

  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <Text style={styles.title}>My day</Text>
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
