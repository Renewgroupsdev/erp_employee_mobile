import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, SectionList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ClockIcon } from '../../../shared/icons/Icons';
import { AttendanceEvent } from '../model/attendance.types';
import { groupByDay } from '../model/attendance.utils';
import { AttendanceService } from '../service/attendanceService';

import HistoryRow from './components/HistoryRow';

type Section = ReturnType<typeof groupByDay>[number];

const PER_PAGE = 30;

/** Full attendance history: GET attendance/history only (paged), grouped by day. */
const AttendanceHistoryScreen = () => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [history, setHistory] = useState<AttendanceEvent[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctrlRef = useRef<AbortController | null>(null);

  const load = useCallback(async (target: number, mode: 'initial' | 'refresh' | 'more') => {
    ctrlRef.current?.abort();
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    if (mode === 'initial') {
      setLoading(true);
    } else if (mode === 'refresh') {
      setRefreshing(true);
    } else {
      setLoadingMore(true);
    }
    try {
      const res = await AttendanceService.fetchHistory({ page: target, perPage: PER_PAGE }, ctrl.signal);
      setHistory(prev => {
        if (target === 1) {
          return res.events;
        }
        const seen = new Set(prev.map(e => e.id));
        return [...prev, ...res.events.filter(e => !seen.has(e.id))];
      });
      setPage(target);
      setHasMore(res.hasMore);
      setError(null);
    } catch (e) {
      if (ctrl.signal.aborted) {
        return;
      }
      setError(e instanceof Error ? e.message : 'Could not load attendance history.');
    } finally {
      if (!ctrl.signal.aborted) {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    load(1, 'initial');
    return () => ctrlRef.current?.abort();
  }, [load]);

  const onRefresh = useCallback(() => load(1, 'refresh'), [load]);
  const onEndReached = useCallback(() => {
    if (hasMore && !loading && !loadingMore && !refreshing && !error) {
      load(page + 1, 'more');
    }
  }, [hasMore, loading, loadingMore, refreshing, error, page, load]);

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
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.4}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        initialNumToRender={12}
        windowSize={7}
        ListFooterComponent={loadingMore ? <ActivityIndicator style={styles.footer} color={colors.primary} /> : undefined}
        ListEmptyComponent={
          loading ? (
            <View style={styles.empty}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : error ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Couldn’t load history</Text>
              <Text style={styles.emptyText}>{error}</Text>
              <TouchableOpacity style={styles.retry} onPress={() => load(1, 'initial')}>
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <ClockIcon color={colors.primarySoftText} size={26} />
              </View>
              <Text style={styles.emptyTitle}>No history yet</Text>
              <Text style={styles.emptyText}>Your attendance records will show up here.</Text>
            </View>
          )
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
    footer: { paddingVertical: 16 },
    retry: {
      marginTop: 12,
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderRadius: 10,
      backgroundColor: c.primary,
    },
    retryText: { color: '#fff', fontWeight: '700', fontSize: 13 },
    emptyTitle: { fontSize: 15, fontWeight: '700', color: c.text },
    emptyText: { fontSize: 13, color: c.textSecondary, marginTop: 4, textAlign: 'center' },
  });

export default memo(AttendanceHistoryScreen);
