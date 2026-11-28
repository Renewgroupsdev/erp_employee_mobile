import React, { memo, useCallback, useMemo } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ClockIcon } from '../../../shared/icons/Icons';
import { AttendanceEvent } from '../model/attendance.types';
import { groupByDay } from '../model/attendance.utils';
import { useAttendanceState } from '../service/attendanceStore';

import HistoryRow from './components/HistoryRow';

type Section = ReturnType<typeof groupByDay>[number];

/** Full attendance history: every saved event, grouped by day, in a scrolling list. */
const AttendanceHistoryScreen = () => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const { history } = useAttendanceState();

  const sections = useMemo(() => groupByDay(history), [history]);

  const renderItem = useCallback(
    ({ item, index, section }: { item: AttendanceEvent; index: number; section: Section }) => (
      <View style={styles.rowWrap}>
        <HistoryRow event={item} last={index === section.data.length - 1} />
      </View>
    ),
    [styles.rowWrap],
  );

  const renderHeader = useCallback(
    ({ section }: { section: Section }) => (
      <Text style={styles.day}>{section.title}</Text>
    ),
    [styles.day],
  );

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <SectionList
        sections={sections}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        renderSectionHeader={renderHeader}
        stickySectionHeadersEnabled
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        initialNumToRender={12}
        windowSize={7}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <ClockIcon color={colors.primarySoftText} size={26} />
            </View>
            <Text style={styles.emptyTitle}>No history yet</Text>
            <Text style={styles.emptyText}>Your logins and attendance will show up here.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    list: { paddingHorizontal: 16, paddingBottom: 24, flexGrow: 1 },
    day: {
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 0.6,
      color: c.textSecondary,
      textTransform: 'uppercase',
      backgroundColor: c.background, // hides rows scrolling under the sticky header
      paddingTop: 16,
      paddingBottom: 10,
    },
    rowWrap: { paddingHorizontal: 4 },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
    emptyIcon: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 10,
    },
    emptyTitle: { fontSize: 15, fontWeight: '700', color: c.text },
    emptyText: { fontSize: 13, color: c.textSecondary, marginTop: 4, textAlign: 'center' },
  });

export default memo(AttendanceHistoryScreen);
