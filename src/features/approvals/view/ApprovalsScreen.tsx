import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { AppAlert } from '../../../shared/alert';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApprovalsService } from '../service/approvalsService';
import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { ChevronRightIcon } from '../../../shared/icons/Icons';
import { formatDate } from '../../dashboard/model/dashboard.utils';
import {
  APPROVAL_LABELS,
  ApprovalRequest,
  ApprovalType,
  setApprovals,
  useApprovalsStore,
} from '../model/approvalsStore';

type Filter = 'all' | ApprovalType;
const FILTERS: Filter[] = ['all', 'leave', 'bill', 'product'];

/** Approvals inbox: Leave, Bills, Products. Pending first, approve / reject in place. */
const ApprovalsScreen = ({ route }: ScreenProps<'Approvals'>) => {
  const styles = useThemedStyles(makeStyles);
  const all = useApprovalsStore();
  const [filter, setFilter] = useState<Filter>(route.params?.type ?? 'all');
  const [showDone, setShowDone] = useState(false);
  // Opened again while already on screen (e.g. an approval notification): show its tab
  useEffect(() => {
    setFilter(route.params?.type ?? 'all');
    setShowDone(false);
  }, [route.params]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // GET approvals every time the screen is shown (apiClient logs the request in __DEV__)
  const load = useCallback(async (signal?: AbortSignal) => {
    setError(null);
    try {
      const page = await ApprovalsService.list({ perPage: 100 }, signal);
      setApprovals(page.items);
    } catch (e) {
      if ((e as { isCancelled?: boolean })?.isCancelled) {
        return;
      }
      setError(e instanceof Error ? e.message : 'Could not load approvals.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      const ctrl = new AbortController();
      load(ctrl.signal);
      return () => ctrl.abort();
    }, [load]),
  );

  const pendingOf = useCallback(
    (f: Filter) => all.filter(a => a.status === 'pending' && (f === 'all' || a.type === f)).length,
    [all],
  );

  const data = useMemo(
    () =>
      all.filter(
        a =>
          (filter === 'all' || a.type === filter) &&
          (showDone ? a.status !== 'pending' : a.status === 'pending'),
      ),
    [all, filter, showDone],
  );

  const confirm = useCallback((item: ApprovalRequest, status: 'approved' | 'rejected') => {
    const verb = status === 'approved' ? 'Approve' : 'Reject';
    AppAlert.show(`${verb} request?`, item.title, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: verb,
        style: status === 'rejected' ? 'destructive' : 'default',
        onPress: async () => {
          try {
            // POST approvals/{id}/approve | reject (the store is updated after the server accepts)
            if (status === 'approved') {
              await ApprovalsService.approve(item.id);
            } else {
              await ApprovalsService.reject(item.id, 'Rejected from the mobile app');
            }
          } catch (e) {
            AppAlert.show(`Could not ${verb.toLowerCase()}`, e instanceof Error ? e.message : 'Try again.', [{ text: 'OK' }]);
          }
        },
      },
    ]);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: ApprovalRequest }) => (
      <ApprovalCard item={item} onDecide={confirm} styles={styles} />
    ),
    [confirm, styles],
  );

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      {/* Type filter */}
      <View style={styles.filters}>
        {FILTERS.map(f => {
          const active = f === filter;
          const count = pendingOf(f);
          return (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {f === 'all' ? 'All' : APPROVAL_LABELS[f]}
              </Text>
              {count > 0 && (
                <View style={[styles.chipCount, active && styles.chipCountActive]}>
                  <Text style={[styles.chipCountText, active && styles.chipCountTextActive]}>{count}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      {/* Pending / Done */}
      <View style={styles.segment}>
        {(['Pending', 'Done'] as const).map(label => {
          const active = (label === 'Done') === showDone;
          return (
            <Pressable
              key={label}
              onPress={() => setShowDone(label === 'Done')}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={data}
        keyExtractor={a => a.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              {loading ? 'Loading...' : error ? 'Could not load approvals' : showDone ? 'Nothing here yet' : 'All caught up'}
            </Text>
            <Text style={styles.emptyText}>
              {loading
                ? 'Please wait.'
                : error
                  ? error
                  : showDone
                    ? 'Approved and rejected requests show here.'
                    : 'No requests waiting for you.'}
            </Text>
            {error && !loading ? (
              <Pressable onPress={() => { setLoading(true); load(); }} accessibilityRole="button" style={[styles.btn, styles.approveBtn, { flex: 0, paddingHorizontal: 24, marginTop: 12 }]}>
                <Text style={styles.approveText}>Retry</Text>
              </Pressable>
            ) : null}
          </View>
        }
      />
    </SafeAreaView>
  );
};

const ApprovalCard = memo(
  ({
    item,
    onDecide,
    styles,
  }: {
    item: ApprovalRequest;
    onDecide: (item: ApprovalRequest, status: 'approved' | 'rejected') => void;
    styles: ReturnType<typeof makeStyles>;
  }) => {
    const { colors } = useAppThemeContext();
    const pending = item.status === 'pending';
    const approved = item.status === 'approved';
    // Details (employee info + request details + actions) are hidden until opened
    const [open, setOpen] = useState(false);
    const toggle = useCallback(() => setOpen(o => !o), []);

    const employeeRows = [
      { label: 'Emp ID', value: item.employee?.empId || '—' },
      { label: 'Branch', value: item.employee?.branch || '—' },
      {
        label: 'Joined date',
        value: item.employee?.joined ? formatDate(item.employee.joined) : '—',
      },
    ];

    return (
      <View style={styles.card}>
        {/* Summary row: always visible, compact */}
        <Pressable
          onPress={toggle}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={`${item.title}. ${open ? 'Hide' : 'Show'} details`}
          style={styles.cardHead}
        >
          <View style={styles.flex}>
            <View style={styles.tagRow}>
              <View style={styles.typeTag}>
                <Text style={styles.typeTagText}>{APPROVAL_LABELS[item.type]}</Text>
              </View>
              {!pending && (
                <View style={[styles.status, approved ? styles.statusOk : styles.statusNo]}>
                  <Text style={[styles.statusText, approved ? styles.statusOkText : styles.statusNoText]}>
                    {approved ? 'Approved' : 'Rejected'}
                  </Text>
                </View>
              )}
              <Text style={styles.time}>{item.time}</Text>
            </View>
            <Text style={styles.title} numberOfLines={open ? undefined : 2}>
              {item.title}
            </Text>
            <Text style={styles.sub} numberOfLines={open ? undefined : 1}>
              {item.subtitle}
            </Text>
          </View>

          <View style={styles.headRight}>
            {item.highlight ? <Text style={styles.highlight}>{item.highlight}</Text> : null}
            {/* Small dropdown button */}
            <View style={styles.chevronBtn}>
              <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
                <ChevronRightIcon color={colors.primarySoftText} size={14} strokeWidth={2.6} />
              </View>
            </View>
          </View>
        </Pressable>

        {open && (
          <View style={styles.expanded}>
            {/* Employee */}
            <View style={styles.details}>
              {employeeRows.map(d => (
                <View key={d.label} style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{d.label}</Text>
                  <Text style={styles.detailValue}>{d.value}</Text>
                </View>
              ))}
            </View>

            {/* Request */}
            <View style={styles.details}>
              {item.details.map(d => (
                <View key={d.label} style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{d.label}</Text>
                  <Text style={styles.detailValue}>{d.value}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.meta}>Requested by {item.requestedBy}</Text>

            {pending && (
              <View style={styles.actions}>
                <Pressable
                  onPress={() => onDecide(item, 'rejected')}
                  accessibilityRole="button"
                  accessibilityLabel={`Reject ${item.title}`}
                  style={[styles.btn, styles.rejectBtn]}
                >
                  <Text style={styles.rejectText}>Reject</Text>
                </Pressable>
                <Pressable
                  onPress={() => onDecide(item, 'approved')}
                  accessibilityRole="button"
                  accessibilityLabel={`Approve ${item.title}`}
                  style={[styles.btn, styles.approveBtn]}
                >
                  <Text style={styles.approveText}>Approve</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}
      </View>
    );
  },
);

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },

    filters: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 14 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 14,
      minHeight: 36,
      borderRadius: 999,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
    },
    chipActive: { backgroundColor: c.primary, borderColor: c.primary },
    chipText: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
    chipTextActive: { color: c.onPrimary },
    chipCount: {
      minWidth: 18,
      height: 18,
      paddingHorizontal: 5,
      borderRadius: 9,
      backgroundColor: c.badge,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chipCountActive: { backgroundColor: c.onPrimary },
    chipCountText: { fontSize: 10.5, fontWeight: '800', color: c.badgeText },
    chipCountTextActive: { color: c.primary },

    segment: {
      flexDirection: 'row',
      marginHorizontal: 16,
      marginTop: 12,
      padding: 3,
      borderRadius: 12,
      backgroundColor: c.mutedChip,
    },
    segmentBtn: { flex: 1, minHeight: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    segmentBtnActive: { backgroundColor: c.card },
    segmentText: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
    segmentTextActive: { color: c.text, fontWeight: '700' },

    list: { padding: 16, gap: 10, flexGrow: 1 },
    // Compact card: only the summary row shows until it is opened
    card: {
      backgroundColor: c.card,
      borderRadius: 16,
      paddingVertical: 12,
      paddingHorizontal: 14,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
    },
    cardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    tagRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 5 },
    typeTag: {
      backgroundColor: c.primarySoft,
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 6,
    },
    typeTagText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5, color: c.primarySoftText, textTransform: 'uppercase' },
    time: { fontSize: 11, color: c.placeholder },
    title: { fontSize: 14.5, fontWeight: '700', color: c.text },
    sub: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
    headRight: { alignItems: 'flex-end', gap: 8 },
    highlight: { fontSize: 15, fontWeight: '800', color: c.text },
    // Small dropdown button (the whole header is tappable too)
    chevronBtn: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },

    expanded: {
      marginTop: 12,
      paddingTop: 2,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    details: {
      marginTop: 10,
      padding: 12,
      borderRadius: 12,
      backgroundColor: c.subtleBackground,
      gap: 8,
    },
    detailRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
    detailLabel: { fontSize: 12.5, color: c.textSecondary },
    detailValue: { flexShrink: 1, fontSize: 13, fontWeight: '600', color: c.text, textAlign: 'right' },
    meta: { fontSize: 12, color: c.placeholder, marginTop: 10 },

    actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
    btn: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    rejectBtn: { borderWidth: 1, borderColor: c.error, backgroundColor: c.errorBackground },
    rejectText: { fontSize: 14, fontWeight: '700', color: c.error },
    approveBtn: { backgroundColor: c.primary },
    approveText: { fontSize: 14, fontWeight: '700', color: c.onPrimary },

    status: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
    statusOk: { backgroundColor: c.successSoft },
    statusNo: { backgroundColor: c.errorBackground },
    statusText: { fontSize: 10.5, fontWeight: '700' },
    statusOkText: { color: c.successText },
    statusNoText: { color: c.error },

    empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
    emptyTitle: { fontSize: 16, fontWeight: '700', color: c.text },
    emptyText: { fontSize: 13, color: c.textSecondary, marginTop: 4, textAlign: 'center' },
  });

export default memo(ApprovalsScreen);
