import React, { memo, useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { CloseIcon, GridIcon } from '../../../shared/icons/Icons';
import { cardShadow, getTint, Tint } from '../../../shared/ui/tint';
import { SearchIcon } from '../../leads/view/components/leadIcons';
import { formatRupees, PayrollLine } from '../model/hr';
import { HrService } from '../service/hrService';
import { useHrLoad } from '../viewmodel/useHrLoad';
import HrStatus from './HrStatus';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MAX_BACK = 11;
/** Month `back` months before today: API key (YYYY-MM) + label */
const monthAt = (back: number) => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - back);
  return { key: `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}`, label: `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}` };
};
const AVATAR_TINTS: Tint[] = ['primary', 'green', 'orange', 'purple', 'pink', 'blue'];
const initialsOf = (n: string) => n.split(/[\s.]+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('');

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

const SlipCard = memo(({ line }: { line: PayrollLine }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const e = line.employee;
  const av = getTint(colors, AVATAR_TINTS[Number(e.id) % AVATAR_TINTS.length]);
  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={styles.cardTop}>
        <View style={[styles.avatar, { backgroundColor: av.bg }]}><Text style={[styles.avatarText, { color: av.fg }]}>{initialsOf(e.name)}</Text></View>
        <View style={styles.flex}>
          <Text style={styles.name} numberOfLines={1}>{e.name}</Text>
          <Text style={styles.sub} numberOfLines={1}>{[e.code, e.branch].filter(Boolean).join(' · ')}</Text>
        </View>
      </View>

      <View style={styles.netBox}>
        <View>
          <Text style={styles.label}>Net pay</Text>
          <Text style={styles.net}>{formatRupees(line.net)}</Text>
        </View>
        <View style={styles.daysChip}>
          <Text style={styles.daysText}>{line.paidDays} / {line.workingDays} days</Text>
        </View>
      </View>

      <View style={styles.grid}>
        <View style={styles.cell}><Text style={styles.label}>Gross</Text><Text style={styles.value}>{formatRupees(line.gross)}</Text></View>
        <View style={styles.cell}><Text style={styles.label}>Bonus</Text><Text style={[styles.value, line.bonus > 0 && { color: colors.successText }]}>{formatRupees(line.bonus)}</Text></View>
        <View style={styles.cell}><Text style={styles.label}>LOP</Text><Text style={styles.value}>{formatRupees(line.lop)}</Text></View>
        <View style={styles.cell}><Text style={styles.label}>Deductions</Text><Text style={[styles.value, { color: colors.error }]}>- {formatRupees(line.deductions)}</Text></View>
      </View>
    </View>
  );
});

/**
 * Payroll & Payslips tab: month switcher, Run Payroll, four stat tiles, search,
 * and one payslip card per employee. Data: GET hr/payroll, POST hr/payroll/process.
 */
const PayrollTab = () => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const listPad = [styles.list, { paddingBottom: insets.bottom + 32 }];
  const [back, setBack] = useState(0); // months before the current month
  const { key: monthKey, label: monthName } = useMemo(() => monthAt(back), [back]);
  const [running, setRunning] = useState(false);
  const [query, setQuery] = useState('');

  // GET hr/payroll?month=YYYY-MM  (a month with no lines = payroll not run yet)
  const load = useHrLoad(signal => HrService.payroll(monthKey, { perPage: 100 }, signal), [monthKey]);
  const lines = useMemo(() => load.data?.items ?? [], [load.data]);
  const isRun = lines.length > 0;

  // POST hr/payroll/process
  const runPayroll = useCallback(async () => {
    setRunning(true);
    try {
      await HrService.processPayroll(monthKey);
      load.reload();
    } catch (e) {
      Alert.alert('Could not run payroll', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setRunning(false);
    }
  }, [monthKey, load.reload]); // eslint-disable-line react-hooks/exhaustive-deps
  const q = query.trim().toLowerCase();
  const rows = lines.filter(l => !q || l.employee.name.toLowerCase().includes(q) || (l.employee.code ?? '').toLowerCase().includes(q));
  const totals = (load.data as { totals?: unknown } | null)?.totals as Partial<Record<'gross' | 'bonus' | 'deductions' | 'net', number>> | undefined;
  const sum = (k: 'gross' | 'bonus' | 'deductions' | 'net') => totals?.[k] ?? lines.reduce((t, l) => t + (l[k] ?? 0), 0);

  const header = (
    <View style={styles.header}>
      {/* month switcher + run */}
      <View style={styles.topRow}>
        <View style={styles.monthBox}>
          <Pressable onPress={() => setBack(b => Math.min(MAX_BACK, b + 1))} hitSlop={8} disabled={back === MAX_BACK} style={back === MAX_BACK && styles.dim} accessibilityLabel="Previous month">
            <Text style={styles.chev}>‹</Text>
          </Pressable>
          <Text style={styles.monthText}>{monthName}</Text>
          <Pressable onPress={() => setBack(b => Math.max(0, b - 1))} hitSlop={8} disabled={back === 0} style={back === 0 && styles.dim} accessibilityLabel="Next month">
            <Text style={styles.chev}>›</Text>
          </Pressable>
        </View>
        <Pressable onPress={runPayroll} disabled={isRun || running || load.loading} style={[styles.run, isRun && styles.runDone]} accessibilityRole="button">
          <Text style={[styles.runText, isRun && styles.runTextDone]}>{isRun ? '✓ Payroll run' : running ? 'Running...' : '▶  Run Payroll'}</Text>
        </Pressable>
      </View>

      {!isRun && !load.loading && !load.error ? (
        <View style={styles.banner}>
          <View style={styles.bannerIcon}><Text style={styles.bannerI}>i</Text></View>
          <View style={styles.flex}>
            <Text style={styles.bannerTitle}>Payroll not run for {monthName}</Text>
            <Text style={styles.bannerText}>Tap Run Payroll to generate payslips for every employee on the rolls this month.</Text>
          </View>
        </View>
      ) : null}

      <View style={styles.tiles}>
        <Tile label="Employees" value={String(lines.length)} tint="blue" icon="users" />
        <Tile label="Gross payroll" value={formatRupees(sum('gross') + sum('bonus'))} tint="purple" icon="receipt" />
        <Tile label="Deductions" value={formatRupees(sum('deductions'))} tint="orange" icon="clock" />
        <Tile label="Net payable" value={formatRupees(sum('net'))} tint="green" icon="check" />
      </View>

      <View style={[styles.search, cardShadow(colors, isDark, true)]}>
        <View style={styles.searchBadge}><SearchIcon color={colors.primary} size={17} /></View>
        <TextInput value={query} onChangeText={setQuery} placeholder="Search by employee or code" placeholderTextColor={colors.placeholder} style={styles.searchInput} autoCorrect={false} />
        {query ? <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search"><CloseIcon color={colors.textSecondary} size={18} /></Pressable> : null}
      </View>

      <View style={styles.countRow}>
        <Text style={styles.countTitle}>{monthName}</Text>
        <View style={styles.countBadge}><Text style={styles.countText}>{rows.length}</Text></View>
      </View>
    </View>
  );

  return (
    <>
      <FlatList
        data={rows}
        keyExtractor={l => l.employee.id}
        renderItem={({ item }) => <SlipCard line={item} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          load.loading || load.error ? (
            <HrStatus loading={load.loading} error={load.error} onRetry={load.reload} />
          ) : (
            <Text style={styles.empty}>{isRun ? 'No records found.' : 'No payslips yet - run payroll for this month.'}</Text>
          )
        }
        refreshControl={<RefreshControl refreshing={load.refreshing} onRefresh={load.refresh} />}
        contentContainerStyle={listPad}
        showsVerticalScrollIndicator={false}
      />
    </>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    dim: { opacity: 0.3 },
    list: { padding: 16, paddingBottom: 32, gap: 12 },
    header: { gap: 12 },
    topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    monthBox: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 42, paddingHorizontal: 16, borderRadius: 21, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    chev: { fontSize: 24, fontWeight: '700', color: c.primary, lineHeight: 26 },
    monthText: { fontSize: 14, fontWeight: '800', color: c.text },
    run: { height: 42, paddingHorizontal: 18, borderRadius: 21, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    runDone: { backgroundColor: c.successSoft },
    runText: { fontSize: 13, fontWeight: '800', color: c.onPrimary },
    runTextDone: { color: c.successText },

    banner: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: 16, backgroundColor: c.primarySoft, borderLeftWidth: 4, borderLeftColor: c.primary },
    bannerIcon: { width: 22, height: 22, borderRadius: 11, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    bannerI: { fontSize: 12, fontWeight: '800', color: c.onPrimary },
    bannerTitle: { fontSize: 13, fontWeight: '800', color: c.primarySoftText },
    bannerText: { fontSize: 12, color: c.primarySoftText, marginTop: 2 },

    tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
    tile: { width: '48%', flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16 },
    tileIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    tileValue: { fontSize: 17, fontWeight: '800' },
    tileLabel: { fontSize: 11, fontWeight: '600', color: c.textSecondary },

    search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 8, borderRadius: 24, backgroundColor: c.surface },
    searchBadge: { width: 32, height: 32, borderRadius: 16, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    searchInput: { flex: 1, fontSize: 14, color: c.text, paddingVertical: 0 },
    countRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    countTitle: { fontSize: 16, fontWeight: '800', color: c.text },
    countBadge: { minWidth: 26, height: 22, paddingHorizontal: 8, borderRadius: 11, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    countText: { fontSize: 12, fontWeight: '800', color: c.primarySoftText },

    card: { padding: 14, borderRadius: 20, backgroundColor: c.surface, gap: 12 },
    cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 14, fontWeight: '800' },
    name: { fontSize: 15, fontWeight: '800', color: c.text },
    sub: { fontSize: 11, color: c.textSecondary, marginTop: 2, fontWeight: '600' },
    netBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 14, backgroundColor: c.primarySoft },
    net: { fontSize: 24, fontWeight: '800', color: c.primarySoftText },
    daysChip: { paddingHorizontal: 12, height: 28, borderRadius: 14, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' },
    daysText: { fontSize: 12, fontWeight: '800', color: c.primary },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
    cell: { width: '48%', borderLeftWidth: 3, borderLeftColor: c.primarySoft, paddingLeft: 10 },
    label: { fontSize: 10, fontWeight: '700', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: 0.3 },
    value: { fontSize: 14, fontWeight: '800', color: c.text, marginTop: 2 },

    empty: { fontSize: 14, color: c.textSecondary, textAlign: 'center', padding: 24 },
  });

export default memo(PayrollTab);
