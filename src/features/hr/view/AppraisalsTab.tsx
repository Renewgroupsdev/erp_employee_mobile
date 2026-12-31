import React, { memo, useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { CloseIcon, GridIcon } from '../../../shared/icons/Icons';
import { PickerOption, PickerSheet } from '../../../shared/ui/PickerSheet';
import { isoToDisplay } from '../../../core/api';
import { cardShadow, getTint, Tint } from '../../../shared/ui/tint';
import { ChevronDownIcon, PlusIcon, SearchIcon } from '../../leads/view/components/leadIcons';
import {
  AppraisalRecord,
  BonusRecord,
  Employee,
  FlowStatus,
  formatRupees,
} from '../model/hr';
import { monthLabel, toIsoDate } from '../model/appraisalForm';
import { HrService } from '../service/hrService';
import { useEmployeeDirectory, useHrLoad } from '../viewmodel/useHrLoad';
import AppraisalFormModal from './AppraisalFormModal';
import BonusFormModal from './BonusFormModal';
import HrStatus from './HrStatus';

type Mode = 'appraisals' | 'bonus';
type FilterKey = 'status' | 'department' | 'branch';
const ALL_LABEL: Record<FilterKey, string> = { status: 'All Status', department: 'All Department', branch: 'All Branch' };
const STATUS_TINT: Record<FlowStatus, Tint> = { Submitted: 'orange', Approved: 'blue', Released: 'green', Rejected: 'pink' };
const STATUS_LABEL: Record<FlowStatus, string> = { Submitted: 'Pending approval', Approved: 'Awaiting release', Released: 'Released', Rejected: 'Rejected' };
const AVATAR_TINTS: Tint[] = ['primary', 'green', 'orange', 'purple', 'pink', 'blue'];
const initialsOf = (n: string) => n.split(/[\s.]+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('');

const created = (value?: string) => (toIsoDate(value) ? ` · Created ${isoToDisplay(toIsoDate(value))}` : '');

const Tile = memo(({ label, value, tint, icon }: { label: string; value: string; tint: Tint; icon: string }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const t = getTint(colors, tint);
  const Icon = ICON_REGISTRY[icon] ?? GridIcon;
  return (
    <View style={[styles.tile, { backgroundColor: t.tile }]}>
      <View style={[styles.tileIcon, { backgroundColor: t.fg }]}><Icon color={colors.surface} size={16} /></View>
      <View style={styles.flex}>
        <Text style={[styles.tileValue, { color: t.fg }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
        <Text style={styles.tileLabel} numberOfLines={1}>{label}</Text>
      </View>
    </View>
  );
});

const Head = memo(({ emp, status, line }: { emp: Employee; status: FlowStatus; line: string }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const av = getTint(colors, AVATAR_TINTS[Number(emp.id) % AVATAR_TINTS.length]);
  const st = getTint(colors, STATUS_TINT[status]);
  return (
    <View style={styles.cardTop}>
      <View style={[styles.avatar, { backgroundColor: av.bg }]}><Text style={[styles.avatarText, { color: av.fg }]}>{initialsOf(emp.name)}</Text></View>
      <View style={styles.flex}>
        <Text style={styles.name} numberOfLines={1}>{emp.name}</Text>
        <Text style={styles.sub} numberOfLines={1}>{emp.designation} · {line}</Text>
      </View>
      <View style={[styles.pill, { backgroundColor: st.bg }]}>
        <View style={[styles.dot, { backgroundColor: st.fg }]} />
        <Text style={[styles.pillText, { color: st.fg }]}>{STATUS_LABEL[status]}</Text>
      </View>
    </View>
  );
});

const Actions = memo(({ status, release, onAct }: { status: FlowStatus; release: string; onAct: (s: FlowStatus) => void }) => {
  const styles = useThemedStyles(makeStyles);
  if (status === 'Submitted') {
    return (
      <Pressable onPress={() => onAct('Approved')} style={[styles.act, styles.actPrimary]} accessibilityRole="button"><Text style={styles.actPrimaryText}>Approve</Text></Pressable>
    );
  }
  if (status === 'Approved') {
    return (
      <Pressable onPress={() => onAct('Released')} style={[styles.act, styles.actPrimary]} accessibilityRole="button"><Text style={styles.actPrimaryText}>{release}</Text></Pressable>
    );
  }
  return null;
});

const AppraisalCard = memo(({ r, emp, onAct }: { r: AppraisalRecord; emp?: Employee; onAct: (id: string, s: FlowStatus) => void }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  if (!emp) {
    return null;
  }
  const hasGross = typeof emp.monthlyGross === 'number';
  const newGross = hasGross ? Math.round(emp.monthlyGross * (1 + r.incrementPct / 100)) : 0;
  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <Head emp={emp} status={r.status} line={r.cycle} />
      <View style={styles.rateRow}>
        <Text style={styles.stars}>{'★'.repeat(r.rating)}<Text style={{ color: colors.border }}>{'★'.repeat(5 - r.rating)}</Text></Text>
        <Text style={styles.kpiText}>KPI {r.kpi}%</Text>
      </View>
      <View style={styles.track}><View style={[styles.fill, { width: `${r.kpi}%`, backgroundColor: r.kpi >= 80 ? colors.brandGreen : r.kpi >= 60 ? colors.badge : colors.error }]} /></View>
      <View style={styles.box}>
        <View style={styles.flex}><Text style={styles.label}>Increment</Text><Text style={[styles.value, { color: r.incrementPct > 0 ? colors.successText : colors.text }]}>{r.incrementPct > 0 ? `+${r.incrementPct}%` : '0%'}</Text></View>
        {hasGross ? <View style={styles.flex2}><Text style={styles.label}>Old → new gross</Text><Text style={styles.value}>{formatRupees(emp.monthlyGross)} → {formatRupees(newGross)}</Text></View> : null}
      </View>
      <Text style={styles.sub}>Effective {r.effective}{created(r.createdAt)}</Text>
      <Actions status={r.status} release="Release & revise salary" onAct={s => onAct(r.id, s)} />
    </View>
  );
});

const BonusCard = memo(({ r, emp, onAct }: { r: BonusRecord; emp?: Employee; onAct: (id: string, s: FlowStatus) => void }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  if (!emp) {
    return null;
  }
  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <Head emp={emp} status={r.status} line={r.type} />
      <View style={styles.box}>
        <View style={styles.flex}><Text style={styles.label}>Amount</Text><Text style={styles.value}>{formatRupees(r.amount)}</Text></View>
        <View style={styles.flex}><Text style={styles.label}>Pay month</Text><Text style={styles.value}>{monthLabel(r.payMonth)}</Text></View>
      </View>
      {r.reason ? <Text style={styles.reason}>“{r.reason}”</Text> : null}
      {r.createdAt ? <Text style={styles.sub}>{created(r.createdAt).slice(3)}</Text> : null}
      <Actions status={r.status} release={`Release for ${monthLabel(r.payMonth)}`} onAct={s => onAct(r.id, s)} />
    </View>
  );
});

/**
 * Appraisals & Bonus tab: Appraisals / Bonus switch, four stat tiles, search + status filter,
 * and one card per record. Flow: submitted -> approve -> HR release (POST hr/appraisals/{id}/approve | release, hr/bonuses/{id}/approve).
 */
const AppraisalsTab = () => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const listPad = [styles.list, { paddingBottom: insets.bottom + 32 }];
  const [mode, setMode] = useState<Mode>('appraisals');
  // GET hr/appraisals, hr/bonuses  +  GET hr/employees (to show the person on each card)
  const appLoad = useHrLoad(signal => HrService.appraisals({ perPage: 100 }, signal), []);
  const bonusLoad = useHrLoad(signal => HrService.bonuses({ perPage: 100 }, signal), []);
  const dir = useEmployeeDirectory();
  const apps = useMemo(() => appLoad.data?.items ?? [], [appLoad.data]);
  const bonuses = useMemo(() => bonusLoad.data?.items ?? [], [bonusLoad.data]);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Record<FilterKey, string>>({ status: '', department: '', branch: '' });
  const [picker, setPicker] = useState<FilterKey | null>(null);
  const [adding, setAdding] = useState(false);

  // POST hr/appraisals/{id}/approve | release
  const actApp = useCallback(
    async (id: string, s: FlowStatus) => {
      try {
        await HrService.appraisalAction(id, s === 'Approved' ? 'approve' : 'release');
        appLoad.setData(d => (d ? { ...d, items: d.items.map(r => (r.id === id ? { ...r, status: s } : r)) } : d));
      } catch (e) {
        Alert.alert('Could not update', e instanceof Error ? e.message : 'Try again.');
      }
    },
    [appLoad.setData], // eslint-disable-line react-hooks/exhaustive-deps
  );
  // POST hr/bonuses/{id}/approve
  const actBonus = useCallback(
    async (id: string, s: FlowStatus) => {
      try {
        await HrService.approveBonus(id);
        bonusLoad.setData(d => (d ? { ...d, items: d.items.map(r => (r.id === id ? { ...r, status: s } : r)) } : d));
      } catch (e) {
        Alert.alert('Could not update', e instanceof Error ? e.message : 'Try again.');
      }
    },
    [bonusLoad.setData], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const all = [...apps, ...bonuses];
  const q = query.trim().toLowerCase();
  const match = (employeeId: string, extra: string, st: FlowStatus) => {
    const emp = dir.find(employeeId);
    return (
      (!filters.status || st === filters.status) &&
      (!filters.department || emp?.department === filters.department) &&
      (!filters.branch || emp?.branch === filters.branch) &&
      (!q || (emp?.name ?? '').toLowerCase().includes(q) || extra.toLowerCase().includes(q))
    );
  };
  const appRows = apps.filter(r => match(r.employeeId, r.cycle, r.status));
  const bonusRows = bonuses.filter(r => match(r.employeeId, `${r.type} ${r.reason}`, r.status));

  const unique = (list: string[]) => Array.from(new Set(list.filter(Boolean))).sort().map(v => ({ value: v, label: v }));
  const choices: Record<FilterKey, PickerOption[]> = {
    status: (['Submitted', 'Approved', 'Released', 'Rejected'] as const).map(v => ({ value: v, label: STATUS_LABEL[v] })),
    department: unique(dir.list.map(e => e.department)),
    branch: unique(dir.list.map(e => e.branch)),
  };
  const sheet: PickerOption[] = picker ? [{ value: '', label: ALL_LABEL[picker] }, ...choices[picker]] : [];
  const total = mode === 'appraisals' ? appRows.length : bonusRows.length;
  const year = String(new Date().getFullYear());
  const yearBonus = bonuses.filter(b => b.status === 'Released' && b.payMonth?.includes(year)).reduce((s, b) => s + b.amount, 0);

  const header = (
    <View style={styles.header}>
      <View style={styles.segment}>
        {(['appraisals', 'bonus'] as Mode[]).map(m => {
          const on = m === mode;
          return (
            <Pressable key={m} onPress={() => setMode(m)} style={[styles.seg, on && styles.segOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
              <Text style={[styles.segText, on && styles.segTextOn]}>{m === 'appraisals' ? 'Appraisals' : 'Bonus'}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.tiles}>
        <Tile label="Pending approval" value={String(all.filter(r => r.status === 'Submitted').length)} tint="orange" icon="clock" />
        <Tile label="Awaiting HR release" value={String(all.filter(r => r.status === 'Approved').length)} tint="blue" icon="refresh" />
        <Tile label="Released" value={String(all.filter(r => r.status === 'Released').length)} tint="green" icon="check" />
        <Tile label={`Bonus ${year}`} value={formatRupees(yearBonus)} tint="purple" icon="receipt" />
      </View>

      <View style={[styles.search, cardShadow(colors, isDark, true)]}>
        <View style={styles.searchBadge}><SearchIcon color={colors.link} size={17} /></View>
        <TextInput value={query} onChangeText={setQuery} placeholder="Search employee, cycle or reason" placeholderTextColor={colors.placeholder} style={styles.searchInput} autoCorrect={false} />
        {query ? <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search"><CloseIcon color={colors.textSecondary} size={18} /></Pressable> : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
        {(['status', 'department', 'branch'] as FilterKey[]).map(k => {
          const on = !!filters[k];
          const fg = on ? colors.buttonText : colors.link;
          return (
            <Pressable key={k} onPress={() => setPicker(k)} style={[styles.pillBtn, on && styles.pillBtnOn]} accessibilityRole="button">
              <Text style={[styles.pillBtnText, { color: fg }]}>{choices[k].find(o => o.value === filters[k])?.label ?? ALL_LABEL[k]}</Text>
              <ChevronDownIcon color={fg} size={14} />
            </Pressable>
          );
        })}
      </ScrollView>
      <Pressable onPress={() => setAdding(true)} style={styles.apply} accessibilityRole="button">
        <PlusIcon color={colors.onPrimary} size={14} strokeWidth={2.8} />
        <Text style={styles.applyText}>{mode === 'appraisals' ? 'Add Appraisal' : 'Add Bonus'}</Text>
      </Pressable>
      <Text style={styles.count}>{total} records</Text>
    </View>
  );

  const cur = mode === 'appraisals' ? appLoad : bonusLoad;
  const common = {
    ListHeaderComponent: header,
    contentContainerStyle: listPad,
    showsVerticalScrollIndicator: false,
    ListEmptyComponent: cur.loading || cur.error ? <HrStatus loading={cur.loading} error={cur.error} onRetry={cur.reload} /> : <Text style={styles.empty}>No records found.</Text>,
    refreshControl: <RefreshControl refreshing={cur.refreshing} onRefresh={cur.refresh} />,
  };

  return (
    <>
      {mode === 'appraisals' ? (
        <FlatList data={appRows} keyExtractor={r => r.id} renderItem={({ item }) => <AppraisalCard r={item} emp={dir.find(item.employeeId)} onAct={actApp} />} {...common} />
      ) : (
        <FlatList data={bonusRows} keyExtractor={r => r.id} renderItem={({ item }) => <BonusCard r={item} emp={dir.find(item.employeeId)} onAct={actBonus} />} {...common} />
      )}
      {/* POST hr/appraisals | hr/bonuses */}
      <AppraisalFormModal
        visible={adding && mode === 'appraisals'}
        employees={dir.list}
        onSaved={() => {
          appLoad.refresh();
          bonusLoad.refresh();
        }}
        onClose={() => setAdding(false)}
      />
      <BonusFormModal visible={adding && mode === 'bonus'} employees={dir.list} onSaved={bonusLoad.refresh} onClose={() => setAdding(false)} />
      <PickerSheet
        visible={!!picker}
        title={picker ? { status: 'Status', department: 'Department', branch: 'Branch' }[picker] : ''}
        options={sheet}
        selected={picker ? filters[picker] : ''}
        onSelect={v => {
          if (picker) {
            setFilters(f => ({ ...f, [picker]: v }));
          }
          setPicker(null);
        }}
        onClose={() => setPicker(null)}
      />
    </>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    flex2: { flex: 2 },
    list: { padding: 16, paddingBottom: 32, gap: 12 },
    header: { gap: 12 },
    segment: { flexDirection: 'row', padding: 4, borderRadius: 16, backgroundColor: c.mutedChip },
    seg: { flex: 1, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    segOn: { backgroundColor: c.surface, elevation: 2, shadowColor: c.shadow, shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
    segText: { fontSize: 13, fontWeight: '700', color: c.textSecondary },
    segTextOn: { color: c.link },

    tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
    tile: { width: '48%', flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16 },
    tileIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    tileValue: { fontSize: 19, fontWeight: '800' },
    tileLabel: { fontSize: 11, fontWeight: '600', color: c.textSecondary },

    search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 8, borderRadius: 24, backgroundColor: c.surface },
    searchBadge: { width: 32, height: 32, borderRadius: 16, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    searchInput: { flex: 1, fontSize: 14, color: c.text, paddingVertical: 0 },
    filterRow: { gap: 8 },
    pillBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    pillBtnOn: { backgroundColor: c.primary, borderColor: c.primary },
    pillBtnText: { fontSize: 13, fontWeight: '600' },
    apply: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 44, borderRadius: 22, backgroundColor: c.primary },
    applyText: { fontSize: 13, fontWeight: '800', color: c.onPrimary },
    count: { fontSize: 12, fontWeight: '600', color: c.textSecondary },

    card: { padding: 14, borderRadius: 20, backgroundColor: c.surface, gap: 12 },
    cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 14, fontWeight: '800' },
    name: { fontSize: 15, fontWeight: '800', color: c.text },
    sub: { fontSize: 11, color: c.textSecondary, marginTop: 2, fontWeight: '600' },
    pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, height: 26, borderRadius: 13 },
    dot: { width: 6, height: 6, borderRadius: 3 },
    pillText: { fontSize: 10, fontWeight: '800' },
    rateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    stars: { fontSize: 18, color: c.badge },
    kpiText: { fontSize: 13, fontWeight: '800', color: c.primarySoftText },
    track: { height: 6, borderRadius: 3, backgroundColor: c.mutedChip, overflow: 'hidden', marginTop: -4 },
    fill: { height: 6, borderRadius: 3 },
    box: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 14, backgroundColor: c.subtleBackground },
    label: { fontSize: 10, fontWeight: '700', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: 0.3 },
    value: { fontSize: 13, fontWeight: '800', color: c.text, marginTop: 2 },
    reason: { fontSize: 12, color: c.text, fontStyle: 'italic' },

    act: { flex: 1, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    actPrimary: { backgroundColor: c.primary },
    actPrimaryText: { fontSize: 13, fontWeight: '800', color: c.onPrimary },

    empty: { fontSize: 14, color: c.textSecondary, textAlign: 'center', padding: 24 },
  });

export default memo(AppraisalsTab);
