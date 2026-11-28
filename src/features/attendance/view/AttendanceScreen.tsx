import React, { memo, useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { confirmLogout } from '../../login/service/confirmLogout';
import { NavigationService } from '../../../navigation/navigationRef';
import { Routes } from '../../../navigation/routes';
import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ChevronRightIcon, ClockIcon, LogoutIcon } from '../../../shared/icons/Icons';
import DashboardBackdrop from '../../branchManager/view/components/DashboardBackdrop';
import { cardShadow } from '../../branchManager/view/components/styleUtils';
import { formatLongDate, formatTime } from '../model/attendance.utils';
import { useAttendanceViewModel } from '../viewmodel/useAttendanceViewModel';
import HistoryList from './components/HistoryList';
import LocationDetailsCard from './components/LocationDetailsCard';
import StatusCard from './components/StatusCard';

/**
 * ATTENDANCE (bottom tab)
 *  ┌ White header: title, date, live clock, today summary
 *  ├ Status card: permission / GPS help, Mark attendance, live range meter
 *  ├ Current location: place, area, city, state, lat/lng, accuracy
 *  └ Login & attendance history (timeline by day)
 * The out-of-range alert + auto logout live in AttendanceMonitor (works on every tab).
 */
const AttendanceScreen = () => {
  const vm = useAttendanceViewModel();
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const openHistory = useCallback(() => NavigationService.navigate(Routes.AttendanceHistory), []);

  const summary = [
    { label: 'Last login', value: vm.lastLogin ? formatTime(vm.lastLogin.at) : '—' },
    { label: 'Status', value: vm.active ? 'Present' : 'Not marked', ok: Boolean(vm.active) },
    { label: 'Today’s logs', value: String(vm.todayCount) },
  ];

  return (
    <View style={styles.screen}>
      <DashboardBackdrop />

      {/* ---------- Header ---------- */}
      <View style={styles.header}>
        <View style={styles.headRow}>
          <View style={styles.flex}>
            <Text style={styles.title} accessibilityRole="header">
              Attendance
            </Text>
            <Text style={styles.date}>{formatLongDate(vm.now)}</Text>
          </View>
          <View style={styles.clock} accessibilityLabel={`Time ${formatTime(vm.now)}`}>
            <ClockIcon color={colors.primarySoftText} size={16} strokeWidth={2.2} />
            <Text style={styles.clockText}>{formatTime(vm.now, true)}</Text>
          </View>
          <Pressable
            onPress={confirmLogout}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Log out"
            style={styles.logoutBtn}
          >
            <LogoutIcon color={colors.error} size={18} strokeWidth={2.2} />
          </Pressable>
        </View>

        <View style={styles.summary}>
          {summary.map((item, i) => (
            <View key={item.label} style={[styles.summaryItem, i > 0 && styles.summaryDivider]}>
              <Text
                style={[
                  styles.summaryValue,
                  item.ok === true && { color: colors.successText },
                  item.ok === false && { color: colors.warningText },
                ]}
                numberOfLines={1}
              >
                {item.value}
              </Text>
              <Text style={styles.summaryLabel}>{item.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* ---------- Body ---------- */}
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
      >
        <StatusCard vm={vm} />

        <LocationDetailsCard
          coords={vm.currentCoords}
          place={vm.place}
          placeLoading={vm.placeLoading}
          refreshing={vm.locationStatus === 'loading'}
          onRefresh={vm.refresh}
        />

        <View style={styles.sectionHead}>
          <View style={styles.sectionMark} />
          <Text style={[styles.sectionTitle, styles.flex]} accessibilityRole="header">
            Recent history
          </Text>
          {vm.hasMoreHistory && (
            <Pressable
              onPress={openHistory}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="View full attendance history"
              style={styles.viewAll}
            >
              <Text style={styles.viewAllText}>View full history</Text>
              <ChevronRightIcon color={colors.primarySoftText} size={14} strokeWidth={2.4} />
            </Pressable>
          )}
        </View>
        <HistoryList groups={vm.groups} />
      </ScrollView>
    </View>
  );
};

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.backdropBottom },

    header: {
      backgroundColor: c.surface,
      paddingHorizontal: 18,
      paddingTop: 14,
      paddingBottom: 16,
      borderBottomLeftRadius: 28,
      borderBottomRightRadius: 28,
      borderBottomWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
      zIndex: 1,
      ...cardShadow(c, isDark, true),
    },
    headRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    title: { fontSize: 24, fontWeight: '800', color: c.text, letterSpacing: -0.3 },
    date: { fontSize: 13, color: c.textSecondary, marginTop: 2 },
    clock: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: c.primarySoft,
    },
    logoutBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.errorBackground,
    },
    clockText: {
      fontSize: 13,
      fontWeight: '800',
      color: c.primarySoftText,
      fontVariant: ['tabular-nums'],
    },
    summary: {
      flexDirection: 'row',
      marginTop: 14,
      paddingVertical: 10,
      borderRadius: 16,
      backgroundColor: c.subtleBackground,
    },
    summaryItem: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
    summaryDivider: { borderLeftWidth: 1, borderLeftColor: c.border },
    summaryValue: { fontSize: 14.5, fontWeight: '800', color: c.text },
    summaryLabel: { fontSize: 11, color: c.textSecondary, marginTop: 2 },

    body: { padding: 16, paddingBottom: 28, gap: 16 },
    sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4, marginBottom: -6 },
    sectionMark: { width: 5, height: 18, borderRadius: 3, backgroundColor: c.brandGreen },
    sectionTitle: { fontSize: 17, fontWeight: '800', color: c.text },
    viewAll: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      backgroundColor: c.primarySoft,
    },
    viewAllText: { fontSize: 12, fontWeight: '700', color: c.primarySoftText },
  });

export default memo(AttendanceScreen);
