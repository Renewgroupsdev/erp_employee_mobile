import React, { memo, useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { CalendarIcon, CloseIcon, GridIcon } from '../../../shared/icons/Icons';
import { PickerOption, PickerSheet } from '../../../shared/ui/PickerSheet';
import { cardShadow, getTint, Tint } from '../../../shared/ui/tint';
import { ChevronDownIcon, SearchIcon } from '../../leads/view/components/leadIcons';
import { Employee, LeaveRecord, RequestKind, RequestStatus } from '../model/hr';
import { HrService } from '../service/hrService';
import { useEmployeeDirectory, useHrLoad } from '../viewmodel/useHrLoad';
import HrStatus from './HrStatus';

type Mode = RequestKind | 'Balance';
const MODES: { key: Mode; label: string }[] = [
  { key: 'Leave', label: 'Leave' },
  { key: 'Permission', label: 'Permission' },
  { key: 'Notice', label: 'Notice' },
  { key: 'Balance', label: 'Balance' },
];
const STATUS_TINT: Record<RequestStatus, Tint> = { Pending: 'orange', Approved: 'green', Rejected: 'pink' };
const AVATAR_TINTS: Tint[] = ['primary', 'green', 'orange', 'purple', 'pink', 'blue'];
const KIND_ICON: Record<RequestKind, string> = { Leave: 'calendar', Permission: 'clock', Notice: 'idCard' };

const initialsOf = (name: string) =>
  name.split(/[\s.]+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('');

/* compact stat tile */
const Tile = memo(({ label, value, tint, icon }: { label: string; value: number; tint: Tint; icon: string }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const t = getTint(colors, tint);
  const Icon = ICON_REGISTRY[icon] ?? GridIcon;
  return (
    <View style={[styles.tile, { backgroundColor: t.tile }]}>
      <View style={[styles.tileIcon, { backgroundColor: t.fg }]}>
        <Icon color={colors.surface} size={16} />
      </View>
      <View style={styles.flex}>
        <Text style={[styles.tileValue, { color: t.fg }]}>{value}</Text>
        <Text style={styles.tileLabel} numberOfLines={1}>{label}</Text>
      </View>
    </View>
  );
});

const RequestCard = memo(
  ({ r, emp, onAct, onOpen }: { r: LeaveRecord; emp?: Employee; onAct: (id: string, s: RequestStatus) => void; onOpen: (e: Employee) => void }) => {
    const { colors, isDark } = useAppThemeContext();
    const styles = useThemedStyles(makeStyles);
    const st = getTint(colors, STATUS_TINT[r.status]);
    const av = getTint(colors, AVATAR_TINTS[Number(r.employeeId) % AVATAR_TINTS.length]);
    const Icon = ICON_REGISTRY[KIND_ICON[r.kind]] ?? GridIcon;
    if (!emp) {
      return null;
    }
    return (
      <View style={[styles.card, cardShadow(colors, isDark, false)]}>
        <Pressable onPress={() => onOpen(emp)} style={styles.cardTop} accessibilityRole="button">
          <View style={[styles.avatar, { backgroundColor: av.bg }]}>
            <Text style={[styles.avatarText, { color: av.fg }]}>{initialsOf(emp.name)}</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.name} numberOfLines={1}>{emp.name}</Text>
            <Text style={styles.sub} numberOfLines={1}>{emp.branch} · {r.reqNo}</Text>
          </View>
          <View style={[styles.pill, { backgroundColor: st.bg }]}>
            <View style={[styles.dot, { backgroundColor: st.fg }]} />
            <Text style={[styles.pillText, { color: st.fg }]}>{r.status}</Text>
          </View>
        </Pressable>

        <View style={styles.detail}>
          <View style={styles.typeRow}>
            <Icon color={colors.primary} size={15} />
            <Text style={styles.type}>{r.type}</Text>
            <View style={styles.duration}><Text style={styles.durationText}>{r.duration}</Text></View>
          </View>
          <View style={styles.dateRow}>
            <CalendarIcon color={colors.textSecondary} size={13} />
            <Text style={styles.dates}>{r.from}{r.to !== r.from ? `  →  ${r.to}` : ''}</Text>
          </View>
          <Text style={styles.reason} numberOfLines={2}>“{r.reason}”</Text>
        </View>

        {r.status === 'Pending' ? (
          <View style={styles.actions}>
            <Pressable onPress={() => onAct(r.id, 'Rejected')} style={[styles.act, styles.actGhost]} accessibilityRole="button">
              <Text style={styles.actGhostText}>Reject</Text>
            </Pressable>
            <Pressable onPress={() => onAct(r.id, 'Approved')} style={[styles.act, styles.actPrimary]} accessibilityRole="button">
              <Text style={styles.actPrimaryText}>Approve</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    );
  },
);

const BalanceCard = memo(({ e, onOpen }: { e: Employee; onOpen: (e: Employee) => void }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  // GET hr/employees/{id}/leaves  (balances of this employee, loaded when the card is shown)
  const bal = useHrLoad(signal => HrService.employeeLeaves(e.id, signal), [e.id]);
  const balances = bal.data?.balances ?? [];
  const av = getTint(colors, AVATAR_TINTS[Number(e.id) % AVATAR_TINTS.length]);
  return (
    <Pressable onPress={() => onOpen(e)} style={[styles.card, cardShadow(colors, isDark, false)]} accessibilityRole="button">
      <View style={styles.cardTop}>
        <View style={[styles.avatar, { backgroundColor: av.bg }]}>
          <Text style={[styles.avatarText, { color: av.fg }]}>{initialsOf(e.name)}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={styles.name} numberOfLines={1}>{e.name}</Text>
          <Text style={styles.sub}>{e.designation} · {e.department}</Text>
        </View>
      </View>
      <View style={styles.balGrid}>
        {balances.map(b => {
          const left = b.total - b.used;
          return (
            <View key={b.label} style={styles.bal}>
              <Text style={styles.balLabel}>{b.label}</Text>
              <Text style={styles.balValue}>{left}<Text style={styles.balTotal}> / {b.total}</Text></Text>
              <View style={styles.track}><View style={[styles.fill, { width: `${b.total ? (left / b.total) * 100 : 0}%` }]} /></View>
            </View>
          );
        })}
      </View>
      {bal.loading || bal.error ? <HrStatus loading={bal.loading} error={bal.error} onRetry={bal.reload} /> : null}
    </Pressable>
  );
});

/**
 * Leave & Permission tab: switch Leave / Permission / Notice / Balance, four stat tiles,
 * search + filters, and one card per request with Approve / Reject for pending ones.
 */
const LeaveTab = ({ onOpen }: { onOpen: (e: Employee) => void }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const listPad = [styles.list, { paddingBottom: insets.bottom + 32 }];
  const [mode, setMode] = useState<Mode>('Leave');
  // GET hr/leave-requests  +  GET hr/employees (to show the person on each card)
  const reqLoad = useHrLoad(signal => HrService.leaveRequests({ perPage: 100 }, signal), []);
  const dir = useEmployeeDirectory();
  const requests = useMemo(() => reqLoad.data?.items ?? [], [reqLoad.data]);
  const setRequests = useCallback(
    (fn: (l: LeaveRecord[]) => LeaveRecord[]) => reqLoad.setData(d => (d ? { ...d, items: fn(d.items) } : d)),
    [reqLoad.setData], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [picker, setPicker] = useState(false);

  // POST hr/leave-requests/{id}/approve | reject
  const act = useCallback(
    async (id: string, s: RequestStatus) => {
      try {
        await HrService.decideLeave(id, s === 'Approved' ? 'approve' : 'reject');
        setRequests(list => list.map(r => (r.id === id ? { ...r, status: s } : r)));
      } catch (e) {
        Alert.alert('Could not update', e instanceof Error ? e.message : 'Try again.');
      }
    },
    [setRequests],
  );

  const pending = requests.filter(r => r.status === 'Pending').length;
  const today = HrService.todayDisplay();
  const monthYear = today.slice(3);
  const onLeave = requests.filter(r => r.kind === 'Leave' && r.status === 'Approved' && r.from === today).length;
  const permissions = requests.filter(r => r.kind === 'Permission' && r.to.endsWith(monthYear)).length;
  const approved = requests.filter(r => r.status === 'Approved').length;

  const q = query.trim().toLowerCase();
  const rows = useMemo(
    () =>
      requests.filter(r => {
        const emp = dir.find(r.employeeId);
        return (
          r.kind === mode &&
          (!status || r.status === status) &&
          (!q || [emp?.name ?? '', r.reqNo, r.reason].some(v => v.toLowerCase().includes(q)))
        );
      }),
    [requests, mode, status, q, dir.find], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const balanceRows = useMemo(() => dir.list.filter(e => !q || e.name.toLowerCase().includes(q)), [q, dir.list]);

  const sheet: PickerOption[] = [
    { value: '', label: 'All Status' },
    ...(['Pending', 'Approved', 'Rejected'] as const).map(v => ({ value: v, label: v })),
  ];

  const header = (
    <View style={styles.header}>
      {/* segmented switch + apply */}
      <View style={styles.topRow}>
        <View style={styles.segment}>
          {MODES.map(m => {
            const on = m.key === mode;
            return (
              <Pressable key={m.key} onPress={() => setMode(m.key)} style={[styles.seg, on && styles.segOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                <Text style={[styles.segText, on && styles.segTextOn]} numberOfLines={1}>{m.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.tiles}>
        <Tile label="Pending approval" value={pending} tint="orange" icon="clock" />
        <Tile label="On leave today" value={onLeave} tint="blue" icon="calendar" />
        <Tile label="Permissions this month" value={permissions} tint="purple" icon="refresh" />
        <Tile label="Approved this year" value={approved} tint="green" icon="check" />
      </View>

      <View style={[styles.search, cardShadow(colors, isDark, true)]}>
        <View style={styles.searchBadge}><SearchIcon color={colors.primary} size={17} /></View>
        <TextInput value={query} onChangeText={setQuery} placeholder="Search employee, request no or reason" placeholderTextColor={colors.placeholder} style={styles.searchInput} autoCorrect={false} />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search">
            <CloseIcon color={colors.textSecondary} size={18} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.filterRow}>
        {mode !== 'Balance' ? (
          <Pressable onPress={() => setPicker(true)} style={[styles.pillBtn, !!status && styles.pillBtnOn]} accessibilityRole="button">
            <Text style={[styles.pillBtnText, { color: status ? colors.buttonText : colors.primary }]}>{status || 'All Status'}</Text>
            <ChevronDownIcon color={status ? colors.buttonText : colors.primary} size={14} />
          </Pressable>
        ) : (
          <View />
        )}
      </View>

      <Text style={styles.count}>{mode === 'Balance' ? balanceRows.length : rows.length} records</Text>
    </View>
  );

  const picker_ = (
    <PickerSheet
      visible={picker}
      title="Status"
      options={sheet}
      selected={status}
      onSelect={v => { setStatus(v); setPicker(false); }}
      onClose={() => setPicker(false)}
    />
  );

  const empty = (l: { loading: boolean; error: string | null; reload: () => void }) =>
    l.loading || l.error ? <HrStatus loading={l.loading} error={l.error} onRetry={l.reload} /> : <Text style={styles.empty}>No records found.</Text>;

  return (
    <>
      {mode === 'Balance' ? (
        <FlatList
          data={balanceRows}
          keyExtractor={e => e.id}
          renderItem={({ item }) => <BalanceCard e={item} onOpen={onOpen} />}
          ListHeaderComponent={header}
          ListEmptyComponent={empty(dir)}
          refreshControl={<RefreshControl refreshing={dir.refreshing} onRefresh={dir.refresh} />}
          contentContainerStyle={listPad}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={r => r.id}
          renderItem={({ item }) => <RequestCard r={item} emp={dir.find(item.employeeId)} onAct={act} onOpen={onOpen} />}
          ListHeaderComponent={header}
          ListEmptyComponent={empty(reqLoad)}
          refreshControl={<RefreshControl refreshing={reqLoad.refreshing} onRefresh={reqLoad.refresh} />}
          contentContainerStyle={listPad}
          showsVerticalScrollIndicator={false}
        />
      )}
      {picker_}
    </>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    list: { padding: 16, paddingBottom: 32, gap: 12 },
    header: { gap: 12 },
    topRow: { flexDirection: 'row' },
    segment: { flex: 1, flexDirection: 'row', padding: 4, borderRadius: 16, backgroundColor: c.mutedChip },
    seg: { flex: 1, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    segOn: { backgroundColor: c.surface, elevation: 2, shadowColor: c.shadow, shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
    segText: { fontSize: 12, fontWeight: '700', color: c.textSecondary },
    segTextOn: { color: c.primary },

    tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
    tile: { width: '48%', flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16 },
    tileIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    tileValue: { fontSize: 20, fontWeight: '800' },
    tileLabel: { fontSize: 11, fontWeight: '600', color: c.textSecondary },

    search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 8, borderRadius: 24, backgroundColor: c.surface },
    searchBadge: { width: 32, height: 32, borderRadius: 16, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    searchInput: { flex: 1, fontSize: 14, color: c.text, paddingVertical: 0 },
    filterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    pillBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    pillBtnOn: { backgroundColor: c.primary, borderColor: c.primary },
    pillBtnText: { fontSize: 13, fontWeight: '600' },
    apply: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: c.primary },
    applyText: { fontSize: 13, fontWeight: '800', color: c.onPrimary },
    count: { fontSize: 12, fontWeight: '600', color: c.textSecondary },

    card: { padding: 14, borderRadius: 20, backgroundColor: c.surface, gap: 12 },
    cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 14, fontWeight: '800' },
    name: { fontSize: 15, fontWeight: '800', color: c.text },
    sub: { fontSize: 11, color: c.textSecondary, marginTop: 2, fontWeight: '600' },
    pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 26, borderRadius: 13 },
    dot: { width: 6, height: 6, borderRadius: 3 },
    pillText: { fontSize: 11, fontWeight: '800' },

    detail: { padding: 12, borderRadius: 14, backgroundColor: c.subtleBackground, gap: 8 },
    typeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    type: { flex: 1, fontSize: 14, fontWeight: '800', color: c.text },
    duration: { paddingHorizontal: 10, height: 24, borderRadius: 12, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    durationText: { fontSize: 11, fontWeight: '800', color: c.primarySoftText },
    dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    dates: { fontSize: 12, fontWeight: '600', color: c.textSecondary },
    reason: { fontSize: 12, color: c.text, fontStyle: 'italic' },

    actions: { flexDirection: 'row', gap: 10 },
    act: { flex: 1, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    actGhost: { backgroundColor: c.errorBackground },
    actGhostText: { fontSize: 13, fontWeight: '800', color: c.error },
    actPrimary: { backgroundColor: c.primary },
    actPrimaryText: { fontSize: 13, fontWeight: '800', color: c.onPrimary },

    balGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
    bal: { width: '48%', padding: 10, borderRadius: 14, backgroundColor: c.subtleBackground, gap: 4 },
    balLabel: { fontSize: 11, fontWeight: '700', color: c.textSecondary },
    balValue: { fontSize: 18, fontWeight: '800', color: c.primarySoftText },
    balTotal: { fontSize: 12, fontWeight: '600', color: c.textSecondary },
    track: { height: 5, borderRadius: 3, backgroundColor: c.mutedChip, overflow: 'hidden' },
    fill: { height: 5, borderRadius: 3, backgroundColor: c.primary },

    empty: { fontSize: 14, color: c.textSecondary, textAlign: 'center', padding: 24 },
  });

export default memo(LeaveTab);
