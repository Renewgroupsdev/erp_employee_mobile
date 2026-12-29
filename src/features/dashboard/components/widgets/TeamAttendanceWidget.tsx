import React, { memo, useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { NavigationService } from '../../../../navigation/navigationRef';
import { Routes } from '../../../../navigation/routes';
import { cardShadow, getTint, Tint } from '../../../../shared/ui/tint';
import { AttendanceStatus, DayAttendance } from '../../../hr/model/hr';
import { HrService } from '../../../hr/service/hrService';
import { useCanOr } from '../../../../core/access/accessStore';
import { useRoleGroup } from '../../model/roles';
import { WidgetProps } from '../../types/DashboardTypes';
import { useDashboardContext } from '../../viewmodel/DashboardContext';

const ROWS: { s: AttendanceStatus; label: string; tint: Tint }[] = [
  { s: 'Present', label: 'Present', tint: 'green' },
  { s: 'Late', label: 'Late', tint: 'orange' },
  { s: 'Absent', label: 'Absent', tint: 'pink' },
  { s: 'On Leave', label: 'On leave', tint: 'blue' },
];

/** TEAM_ATTENDANCE: today's present / late / absent / on leave for the team, tap opens HR Management (HR / Admin) */
const TeamAttendanceWidget = (_props: WidgetProps<'TEAM_ATTENDANCE'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const role = useRoleGroup();
  // Today's team attendance from the HR attendance API
  const [list, setList] = useState<DayAttendance[] | null>(null);
  const { reloads } = useDashboardContext();
  useFocusEffect(
    useCallback(() => {
      HrService.teamAttendance(0, { perPage: 100 })
        .then(page => setList(page.items))
        .catch(() => undefined); // the last numbers stay
      // eslint-disable-next-line react-hooks/exhaustive-deps -- reloads: load again after pull to refresh
    }, [reloads]),
  );
  const rows = useMemo(() => list ?? [], [list]);
  const n = (s: AttendanceStatus) => rows.filter(r => r.status === s).length;
  const present = n('Present') + n('Late') + n('Half Day');
  const canOpen = useCanOr('hr.employees.list', role === 'hr' || role === 'admin');

  if (list === null) {
    return null; // nothing from the API (yet)
  }

  return (
    <Pressable
      disabled={!canOpen}
      onPress={() => NavigationService.navigate(Routes.HRManagement)}
      style={[styles.card, cardShadow(colors, isDark, false)]}
      accessibilityRole={canOpen ? 'button' : undefined}
    >
      <View style={styles.top}>
        <View>
          <Text style={styles.title}>Team attendance</Text>
          <Text style={styles.sub}>Today</Text>
        </View>
        <Text style={styles.big}>{present}<Text style={styles.of}> / {rows.length}</Text></Text>
      </View>
      <View style={styles.bar}>
        {ROWS.filter(r => n(r.s) > 0).map(r => (
          <View key={r.s} style={{ flex: n(r.s), backgroundColor: getTint(colors, r.tint).fg }} />
        ))}
      </View>
      <View style={styles.row}>
        {ROWS.map(r => {
          const t = getTint(colors, r.tint);
          return (
            <View key={r.s} style={styles.item}>
              <Text style={[styles.value, { color: t.fg }]}>{n(r.s)}</Text>
              <Text style={styles.label}>{r.label}</Text>
            </View>
          );
        })}
      </View>
    </Pressable>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: { width: '100%', padding: 14, borderRadius: 20, backgroundColor: c.surface, gap: 12 },
    top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: { fontSize: 15, fontWeight: '800', color: c.text },
    sub: { fontSize: 11, color: c.textSecondary, fontWeight: '600' },
    big: { fontSize: 26, fontWeight: '800', color: c.primarySoftText },
    of: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
    bar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', gap: 2, backgroundColor: c.mutedChip },
    row: { flexDirection: 'row' },
    item: { flex: 1, alignItems: 'center' },
    value: { fontSize: 18, fontWeight: '800' },
    label: { fontSize: 11, fontWeight: '600', color: c.textSecondary },
  });

export default memo(TeamAttendanceWidget);
