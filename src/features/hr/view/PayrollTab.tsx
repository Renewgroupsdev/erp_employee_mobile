import React, { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { CloseIcon, GridIcon } from '../../../shared/icons/Icons';
import { PickerOption, PickerSheet } from '../../../shared/ui/PickerSheet';
import { cardShadow, getTint, Tint } from '../../../shared/ui/tint';
import { ChevronDownIcon, SearchIcon } from '../../leads/view/components/leadIcons';
import { Employee, formatRupees, getPayrollLines, PAYROLL_MONTHS, PayrollLine, SAMPLE_EMPLOYEES } from '../model/hr';

type SlipStatus = 'Generated' | 'Paid';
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

const SlipCard = memo(({ line, status, onPay }: { line: PayrollLine; status: SlipStatus; onPay: (id: string) => void }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const e = line.employee;
  const av = getTint(colors, AVATAR_TINTS[Number(e.id) % AVATAR_TINTS.length]);
  const st = getTint(colors, status === 'Paid' ? 'green' : 'orange');
  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={styles.cardTop}>
        <View style={[styles.avatar, { backgroundColor: av.bg }]}><Text style={[styles.avatarText, { color: av.fg }]}>{initialsOf(e.name)}</Text></View>
        <View style={styles.flex}>
          <Text style={styles.name} numberOfLines={1}>{e.name}</Text>
          <Text style={styles.sub} numberOfLines={1}>{e.code} · {e.branch}</Text>
        </View>
        <View style={[styles.pill, { backgroundColor: st.bg }]}>
          <View style={[styles.dot, { backgroundColor: st.fg }]} />
          <Text style={[styles.pillText, { color: st.fg }]}>{status}</Text>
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

      <View style={styles.actions}>
        <Pressable style={[styles.act, styles.actSoft]} accessibilityRole="button"><Text style={styles.actSoftText}>Payslip PDF</Text></Pressable>
        {status === 'Generated' ? (
          <Pressable onPress={() => onPay(e.id)} style={[styles.act, styles.actPrimary]} accessibilityRole="button"><Text style={styles.actPrimaryText}>Mark as paid</Text></Pressable>
        ) : null}
      </View>
    </View>
  );
});

/**
 * Payroll & Payslips tab: month switcher, Run Payroll, four stat tiles, search + status filter,
 * and one payslip card per employee. Mock data; Run Payroll only fills this screen's state.
 */
const PayrollTab = () => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const listPad = [styles.list, { paddingBottom: insets.bottom + 32 }];
  const [month, setMonth] = useState(0);
  const [ran, setRan] = useState<Set<number>>(new Set());
  const [paid, setPaid] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [picker, setPicker] = useState(false);

  const isRun = ran.has(month);
  const lines = useMemo(() => (isRun ? getPayrollLines(SAMPLE_EMPLOYEES, month) : []), [isRun, month]);
  const key = (e: Employee) => `${month}:${e.id}`;
  const slipStatus = useCallback((e: Employee): SlipStatus => (paid.has(`${month}:${e.id}`) ? 'Paid' : 'Generated'), [paid, month]);
  const onPay = useCallback((id: string) => setPaid(p => new Set(p).add(`${month}:${id}`)), [month]);

  const q = query.trim().toLowerCase();
  const rows = lines.filter(l => (!status || slipStatus(l.employee) === status) && (!q || l.employee.name.toLowerCase().includes(q) || l.employee.code.toLowerCase().includes(q)));
  const sum = (f: (l: PayrollLine) => number) => lines.reduce((s, l) => s + f(l), 0);
  const paidCount = lines.filter(l => paid.has(key(l.employee))).length;

  const sheet: PickerOption[] = [{ value: '', label: 'All Status' }, { value: 'Generated', label: 'Generated' }, { value: 'Paid', label: 'Paid' }];
  const monthName = PAYROLL_MONTHS[month];

  const header = (
    <View style={styles.header}>
      {/* month switcher + run */}
      <View style={styles.topRow}>
        <View style={styles.monthBox}>
          <Pressable onPress={() => setMonth(m => Math.max(0, m - 1))} hitSlop={8} disabled={month === 0} style={month === 0 && styles.dim} accessibilityLabel="Previous month">
            <Text style={styles.chev}>‹</Text>
          </Pressable>
          <Text style={styles.monthText}>{monthName}</Text>
          <Pressable onPress={() => setMonth(m => Math.min(PAYROLL_MONTHS.length - 1, m + 1))} hitSlop={8} disabled={month === PAYROLL_MONTHS.length - 1} style={month === PAYROLL_MONTHS.length - 1 && styles.dim} accessibilityLabel="Next month">
            <Text style={styles.chev}>›</Text>
          </Pressable>
        </View>
        <Pressable onPress={() => setRan(r => new Set(r).add(month))} disabled={isRun} style={[styles.run, isRun && styles.runDone]} accessibilityRole="button">
          <Text style={[styles.runText, isRun && styles.runTextDone]}>{isRun ? '✓ Payroll run' : '▶  Run Payroll'}</Text>
        </Pressable>
      </View>

      {!isRun ? (
        <View style={styles.banner}>
          <View style={styles.bannerIcon}><Text style={styles.bannerI}>i</Text></View>
          <View style={styles.flex}>
            <Text style={styles.bannerTitle}>Payroll not run for {monthName}</Text>
            <Text style={styles.bannerText}>Tap Run Payroll to generate payslips for every employee on the rolls this month.</Text>
          </View>
        </View>
      ) : null}

      <View style={styles.tiles}>
        <Tile label="Employees paid" value={`${paidCount} / ${lines.length}`} tint="blue" icon="users" />
        <Tile label="Gross payroll" value={formatRupees(sum(l => l.gross + l.bonus))} tint="purple" icon="receipt" />
        <Tile label="Deductions" value={formatRupees(sum(l => l.deductions))} tint="orange" icon="clock" />
        <Tile label="Net payable" value={formatRupees(sum(l => l.net))} tint="green" icon="check" />
      </View>

      <View style={[styles.search, cardShadow(colors, isDark, true)]}>
        <View style={styles.searchBadge}><SearchIcon color={colors.primary} size={17} /></View>
        <TextInput value={query} onChangeText={setQuery} placeholder="Search by employee or code" placeholderTextColor={colors.placeholder} style={styles.searchInput} autoCorrect={false} />
        {query ? <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search"><CloseIcon color={colors.textSecondary} size={18} /></Pressable> : null}
      </View>

      <View style={styles.filterRow}>
        <Pressable onPress={() => setPicker(true)} style={[styles.pillBtn, !!status && styles.pillBtnOn]} accessibilityRole="button">
          <Text style={[styles.pillBtnText, { color: status ? colors.buttonText : colors.primary }]}>{status || 'All Status'}</Text>
          <ChevronDownIcon color={status ? colors.buttonText : colors.primary} size={14} />
        </Pressable>
        <Pressable style={styles.export} accessibilityRole="button"><Text style={styles.exportText}>Export Payroll</Text></Pressable>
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
        renderItem={({ item }) => <SlipCard line={item} status={slipStatus(item.employee)} onPay={onPay} />}
        ListHeaderComponent={header}
        ListEmptyComponent={<Text style={styles.empty}>{isRun ? 'No records found.' : 'No payslips yet - run payroll for this month.'}</Text>}
        contentContainerStyle={listPad}
        showsVerticalScrollIndicator={false}
      />
      <PickerSheet visible={picker} title="Status" options={sheet} selected={status} onSelect={v => { setStatus(v); setPicker(false); }} onClose={() => setPicker(false)} />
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
    filterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    pillBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    pillBtnOn: { backgroundColor: c.primary, borderColor: c.primary },
    pillBtnText: { fontSize: 13, fontWeight: '600' },
    export: { paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    exportText: { fontSize: 13, fontWeight: '800', color: c.primarySoftText },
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
    pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 26, borderRadius: 13 },
    dot: { width: 6, height: 6, borderRadius: 3 },
    pillText: { fontSize: 11, fontWeight: '800' },
    netBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 14, backgroundColor: c.primarySoft },
    net: { fontSize: 24, fontWeight: '800', color: c.primarySoftText },
    daysChip: { paddingHorizontal: 12, height: 28, borderRadius: 14, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' },
    daysText: { fontSize: 12, fontWeight: '800', color: c.primary },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
    cell: { width: '48%', borderLeftWidth: 3, borderLeftColor: c.primarySoft, paddingLeft: 10 },
    label: { fontSize: 10, fontWeight: '700', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: 0.3 },
    value: { fontSize: 14, fontWeight: '800', color: c.text, marginTop: 2 },
    actions: { flexDirection: 'row', gap: 10 },
    act: { flex: 1, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    actSoft: { backgroundColor: c.primarySoft },
    actSoftText: { fontSize: 13, fontWeight: '800', color: c.primarySoftText },
    actPrimary: { backgroundColor: c.primary },
    actPrimaryText: { fontSize: 13, fontWeight: '800', color: c.onPrimary },

    empty: { fontSize: 14, color: c.textSecondary, textAlign: 'center', padding: 24 },
  });

export default memo(PayrollTab);
