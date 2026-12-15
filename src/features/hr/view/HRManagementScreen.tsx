import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { ScreenProps } from '../../../navigation/types';
import { CloseIcon, GridIcon, PhoneIcon } from '../../../shared/icons/Icons';
import { PickerOption, PickerSheet } from '../../../shared/ui/PickerSheet';
import { cardShadow, getTint, Tint } from '../../../shared/ui/tint';
import { ChevronDownIcon, SearchIcon } from '../../leads/view/components/leadIcons';
import HrStatus from './HrStatus';
import LeaveTab from './LeaveTab';
import AppraisalsTab from './AppraisalsTab';
import PayrollTab from './PayrollTab';
import RecruitmentTab from './RecruitmentTab';
import {
  AttendanceStatus,
  dayLabel,
  DayAttendance,
  Employee,
  EmployeeStatus,
  formatRupees,
  HR_TABS,
  HrTabKey,
} from '../model/hr';
import { HrService } from '../service/hrService';
import { useHrLoad } from '../viewmodel/useHrLoad';

type FilterKey = 'status' | 'department' | 'branch';

const STATUS_TINT: Record<EmployeeStatus, Tint> = { Active: 'green', Onboarding: 'blue', 'On Notice': 'orange' };
const ATT_TINT: Record<AttendanceStatus, Tint> = { Present: 'green', Late: 'orange', 'Half Day': 'purple', Absent: 'pink', 'On Leave': 'blue' };
const AVATAR_TINTS: Tint[] = ['primary', 'green', 'orange', 'purple', 'pink', 'blue'];

const unique = (list: readonly string[]) => Array.from(new Set(list)).sort();
const initialsOf = (name: string) =>
  name.split(/[\s.]+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('');

/* ---------- grid stat card ---------- */
interface StatProps { label: string; value: string; tint: Tint; icon: string }

const StatCard = memo(({ label, value, tint, icon }: StatProps) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const t = getTint(colors, tint);
  const Icon = ICON_REGISTRY[icon] ?? GridIcon;
  return (
    <View style={[styles.stat, { backgroundColor: t.tile }]}>
      <View style={[styles.statIcon, { backgroundColor: t.fg }]}>
        <Icon color={colors.surface} size={16} />
      </View>
      <View style={styles.flex}>
        <Text style={[styles.statValue, { color: t.fg }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
        <Text style={styles.statLabel} numberOfLines={1}>{label}</Text>
      </View>
    </View>
  );
});

/* ---------- employee record ---------- */
const EmployeeRecord = memo(({ item, onOpen, onEdit }: { item: Employee; onOpen: (e: Employee) => void; onEdit: (e: Employee) => void }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const av = getTint(colors, AVATAR_TINTS[Number(item.id) % AVATAR_TINTS.length]);
  const st = getTint(colors, STATUS_TINT[item.status]);
  return (
    <Pressable
      onPress={() => onOpen(item)}
      accessibilityRole="button"
      accessibilityLabel={`View ${item.name}`}
      style={({ pressed }) => [styles.record, cardShadow(colors, isDark, false), pressed && styles.pressed]}
    >
      <View style={styles.recordBody}>
        <View style={styles.recordTop}>
          <View style={[styles.avatar, { backgroundColor: av.bg }]}>
            <Text style={[styles.avatarText, { color: av.fg }]}>{initialsOf(item.name)}</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
            <View style={styles.tagRow}>
              <View style={styles.tag}><Text style={styles.tagText}>{item.designation}</Text></View>
              <Text style={styles.code}>{item.code}</Text>
            </View>
            <Text style={styles.code} numberOfLines={1}>{item.branch} · {item.mobile}</Text>
          </View>
          <View style={[styles.statusPill, { backgroundColor: st.bg }]}>
            <View style={[styles.dot, { backgroundColor: st.fg }]} />
            <Text style={[styles.statusText, { color: st.fg }]}>{item.status}</Text>
          </View>
        </View>

        <View style={styles.moneyRow}>
          <View style={styles.flex}><Text style={styles.moneyLabel}>Department</Text><Text style={styles.moneyValue} numberOfLines={1}>{item.department}</Text></View>
          <View style={styles.flex}><Text style={styles.moneyLabel}>Monthly gross</Text><Text style={styles.moneyValue}>{formatRupees(item.monthlyGross)}</Text></View>
          <View style={styles.flex}><Text style={styles.moneyLabel}>Annual CTC</Text><Text style={styles.moneyValue}>{formatRupees(item.annualCtc)}</Text></View>
        </View>

        <View style={styles.footRow}>
          <Text style={styles.joined}>Joined {item.joined}</Text>
          <View style={styles.actions}>
            <Pressable onPress={() => Linking.openURL(`tel:${item.mobile}`)} hitSlop={6} style={styles.roundBtn} accessibilityLabel="Call">
              <PhoneIcon color={colors.primary} size={16} />
            </Pressable>
            <Pressable onPress={() => onEdit(item)} hitSlop={6} style={styles.editBtn} accessibilityRole="button" accessibilityLabel={'Edit ' + item.name}>
              <Text style={styles.editText}>Edit</Text>
            </Pressable>
            <View style={styles.viewBtn}><Text style={styles.viewText}>View profile  ›</Text></View>
          </View>
        </View>
      </View>
    </Pressable>
  );
});

/* ---------- attendance record ---------- */
const AttendanceRecord = memo(({ item, onOpen }: { item: DayAttendance; onOpen: (e: Employee) => void }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const e = item.employee;
  const t = getTint(colors, ATT_TINT[item.status]);
  const av = getTint(colors, AVATAR_TINTS[Number(e.id) % AVATAR_TINTS.length]);
  return (
    <Pressable
      onPress={() => onOpen(e)}
      accessibilityRole="button"
      style={({ pressed }) => [styles.record, cardShadow(colors, isDark, false), pressed && styles.pressed]}
    >
      <View style={[styles.accent, { backgroundColor: t.fg }]} />
      <View style={styles.recordBody}>
        <View style={styles.recordTop}>
          <View style={[styles.avatar, { backgroundColor: av.bg }]}>
            <Text style={[styles.avatarText, { color: av.fg }]}>{initialsOf(e.name)}</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.name} numberOfLines={1}>{e.name}</Text>
            <Text style={styles.code}>{e.designation} · {e.department}</Text>
          </View>
          <View style={[styles.statusPill, { backgroundColor: t.bg }]}>
            <View style={[styles.dot, { backgroundColor: t.fg }]} />
            <Text style={[styles.statusText, { color: t.fg }]}>{item.status}</Text>
          </View>
        </View>
        <View style={styles.timeRow}>
          <View style={styles.flex}><Text style={styles.moneyLabel}>Check in</Text><Text style={styles.moneyValue}>{item.checkIn}</Text></View>
          <Text style={styles.arrow}>→</Text>
          <View style={styles.flex}><Text style={styles.moneyLabel}>Check out</Text><Text style={styles.moneyValue}>{item.checkOut}</Text></View>
          <View style={styles.hoursBox}><Text style={[styles.hoursText, { color: t.fg }]}>{item.hours}</Text></View>
        </View>
      </View>
    </Pressable>
  );
});

/**
 * HR Management: tab strip, grid stat cards, search / filters and record cards.
 * Every tab loads its data from the HR API (see service/hrService.ts).
 */
const HRManagementScreen = ({ navigation, route }: ScreenProps<'HRManagement'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const listPad = [styles.list, { paddingBottom: insets.bottom + 32 }];

  const asTab = (k?: string): HrTabKey => HR_TABS.find(t => t.key === k)?.key ?? 'employees';
  const [tab, setTab] = useState<HrTabKey>(asTab(route.params?.tab));
  // Drawer sub menu item tapped while this screen is already open
  const wantedTab = route.params?.tab;
  const wantedAt = route.params?.at;
  useEffect(() => {
    if (wantedTab) {
      setTab(asTab(wantedTab));
      setQuery('');
    }
  }, [wantedTab, wantedAt]); // eslint-disable-line react-hooks/exhaustive-deps
  // Keep the active tab visible in the tab strip (menu taps can pick a tab that is off screen)
  const stripRef = useRef<{ scrollTo: (o: { x: number; animated?: boolean }) => void } | null>(null);
  const tabX = useRef<Record<string, number>>({});
  const scrollToTab = useCallback((key: string) => {
    const x = tabX.current[key];
    if (x !== undefined) {
      stripRef.current?.scrollTo({ x: Math.max(0, x - 16), animated: true });
    }
  }, []);
  useEffect(() => {
    scrollToTab(tab);
  }, [tab, scrollToTab]);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Record<FilterKey, string>>({ status: '', department: '', branch: '' });
  const [picker, setPicker] = useState<FilterKey | null>(null);
  const [dayOffset, setDayOffset] = useState(0);
  const [attFilter, setAttFilter] = useState<'All' | AttendanceStatus>('All');

  // GET hr/employees  (always loaded: stats, filters and the attendance total use it)
  const empLoad = useHrLoad(signal => HrService.employees({ perPage: 100 }, signal), []);
  const employees = useMemo(() => empLoad.data?.items ?? [], [empLoad.data]);
  // GET hr/attendance?date=  (only while the Attendance tab is open)
  const attLoad = useHrLoad(
    signal => (tab === 'attendance' ? HrService.teamAttendance(dayOffset, { perPage: 100 }, signal) : Promise.resolve(null)),
    [tab, dayOffset],
  );

  const openEmployee = useCallback((e: Employee) => navigation.navigate('EmployeeDetail', { employeeId: e.id }), [navigation]);

  const editEmployee = useCallback((e: Employee) => navigation.navigate('EmployeeForm', { employeeId: e.id }), [navigation]);
  const addEmployee = useCallback(() => navigation.navigate('EmployeeForm'), [navigation]);

  // Refresh the list when coming back from Add / Edit Employee
  const firstFocus = useRef(true);
  const reloadEmployees = empLoad.refresh;
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reloadEmployees();
    }, [reloadEmployees]),
  );

  // "+ Add" in the screen header (right end), only while the Employees tab is open
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight:
        tab === 'employees'
          ? () => (
              <Pressable onPress={addEmployee} accessibilityRole="button" accessibilityLabel="Add employee" hitSlop={8} style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}>
                <Text style={styles.addText}>+ Add Employee</Text>
              </Pressable>
            )
          : undefined,
    });
  }, [navigation, tab, addEmployee, styles]);

  const count = (s: EmployeeStatus) => employees.filter(e => e.status === s).length;
  const stats: StatProps[] = [
    { label: 'Active employees', value: String(count('Active')), tint: 'green', icon: 'users' },
    { label: 'Onboarding', value: String(count('Onboarding')), tint: 'blue', icon: 'user' },
    { label: 'On notice', value: String(count('On Notice')), tint: 'orange', icon: 'clock' },
    { label: 'Monthly payroll', value: formatRupees(employees.reduce((s, e) => s + e.monthlyGross, 0)), tint: 'purple', icon: 'receipt' },
  ];

  const options = useMemo(
    () => ({ status: ['Active', 'Onboarding', 'On Notice'], department: unique(employees.map(e => e.department)), branch: unique(employees.map(e => e.branch)) }),
    [employees],
  );
  const allLabel = { status: 'All Status', department: 'All Department', branch: 'All Branch' };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return employees.filter(
      e =>
        (!filters.status || e.status === filters.status) &&
        (!filters.department || e.department === filters.department) &&
        (!filters.branch || e.branch === filters.branch) &&
        (!q || [e.name, e.code, e.designation, e.mobile].some(v => v.toLowerCase().includes(q))),
    );
  }, [employees, filters, query]);

  const sheetOptions = useMemo<PickerOption[]>(
    () => (picker ? [{ value: '', label: allLabel[picker] }, ...options[picker].map(v => ({ value: v, label: v }))] : []),
    [picker, options], // eslint-disable-line react-hooks/exhaustive-deps
  );

  /* attendance */
  const dayRows = useMemo(() => attLoad.data?.items ?? [], [attLoad.data]);
  const attCount = (s: AttendanceStatus) => dayRows.filter(r => r.status === s).length;
  const attRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dayRows.filter(
      r => (attFilter === 'All' || r.status === attFilter) && (!q || r.employee.name.toLowerCase().includes(q) || r.employee.code.toLowerCase().includes(q)),
    );
  }, [dayRows, attFilter, query]);

  const searchBox = (placeholder: string) => (
    <View style={[styles.search, cardShadow(colors, isDark, true)]}>
      <View style={styles.searchBadge}><SearchIcon color={colors.primary} size={17} /></View>
      <TextInput value={query} onChangeText={setQuery} placeholder={placeholder} placeholderTextColor={colors.placeholder} style={styles.searchInput} autoCorrect={false} />
      {query ? (
        <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search">
          <CloseIcon color={colors.textSecondary} size={18} />
        </Pressable>
      ) : null}
    </View>
  );

  const employeesHeader = (
    <View style={styles.header}>
      <View style={styles.statGrid}>{stats.map(s => <StatCard key={s.label} {...s} />)}</View>
      {searchBox('Search by name, code, designation or mobile')}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
        {(['status', 'department', 'branch'] as FilterKey[]).map(k => {
          const on = !!filters[k];
          const fg = on ? colors.buttonText : colors.primary;
          return (
            <Pressable key={k} onPress={() => setPicker(k)} style={[styles.pill, on && styles.pillOn]} accessibilityRole="button">
              <Text style={[styles.pillText, { color: fg }]}>{filters[k] || allLabel[k]}</Text>
              <ChevronDownIcon color={fg} size={14} />
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={styles.countRow}>
        <Text style={styles.countTitle}>Employees</Text>
        <View style={styles.countBadge}><Text style={styles.countText}>{filtered.length}</Text></View>
      </View>
    </View>
  );

  const present = attCount('Present') + attCount('Late') + attCount('Half Day');
  const segs: { s: AttendanceStatus; n: number }[] = (['Present', 'Late', 'Half Day', 'Absent', 'On Leave'] as AttendanceStatus[]).map(s => ({ s, n: attCount(s) }));
  const summary: { s: AttendanceStatus; label: string }[] = [
    { s: 'Present', label: 'Present' },
    { s: 'Late', label: 'Late' },
    { s: 'Absent', label: 'Absent' },
    { s: 'On Leave', label: 'On leave' },
  ];
  const attendanceHeader = (
    <View style={styles.header}>
      {/* 7 days, always visible */}
      <View style={styles.days}>
        {[6, 5, 4, 3, 2, 1, 0].map(o => {
          const d = dayLabel(o);
          const on = o === dayOffset;
          return (
            <Pressable key={o} onPress={() => setDayOffset(o)} style={[styles.day, on && styles.dayOn]} accessibilityRole="button">
              <Text style={[styles.dayWk, on && styles.dayOnText]}>{d.wk}</Text>
              <Text style={[styles.dayNo, on && styles.dayOnText]}>{d.dd}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* one summary card: total + bar + tap-to-filter counts */}
      <View style={[styles.sumCard, cardShadow(colors, isDark, false)]}>
        <View style={styles.sumTop}>
          <View>
            <Text style={styles.sumDate}>{dayLabel(dayOffset).full}</Text>
            <Text style={styles.sumTitle}>
              {present}
              <Text style={styles.sumOf}> / {employees.length} present</Text>
            </Text>
          </View>
          {attFilter !== 'All' ? (
            <Pressable onPress={() => setAttFilter('All')} style={styles.clear} accessibilityRole="button">
              <Text style={styles.clearText}>Clear filter</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.segBar}>
          {segs.filter(x => x.n > 0).map(x => (
            <View key={x.s} style={{ flex: x.n, backgroundColor: getTint(colors, ATT_TINT[x.s]).fg }} />
          ))}
        </View>
        <View style={styles.sumRow}>
          {summary.map(x => {
            const t = getTint(colors, ATT_TINT[x.s]);
            const on = attFilter === x.s;
            return (
              <Pressable
                key={x.s}
                onPress={() => setAttFilter(on ? 'All' : x.s)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={[styles.sumItem, on && { backgroundColor: t.bg }]}
              >
                <Text style={[styles.sumValue, { color: t.fg }]}>{attCount(x.s)}</Text>
                <View style={styles.sumLabelRow}>
                  <View style={[styles.dot, { backgroundColor: t.fg }]} />
                  <Text style={styles.sumLabel}>{x.label}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {searchBox('Search employee')}
      <View style={styles.countRow}>
        <Text style={styles.countTitle}>Records</Text>
        <View style={styles.countBadge}><Text style={styles.countText}>{attRows.length}</Text></View>
      </View>
    </View>
  );

  const activeTab = HR_TABS.find(t => t.key === tab)!;
  const ActiveIcon = ICON_REGISTRY[activeTab.icon] ?? GridIcon;

  return (
    <View style={styles.screen}>
      <View style={styles.tabBar}>
        <ScrollView ref={r => { stripRef.current = r as unknown as typeof stripRef.current; }} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {HR_TABS.map((t, i) => {
            const on = t.key === tab;
            const Icon = ICON_REGISTRY[t.icon] ?? GridIcon;
            return (
              <Pressable
                key={t.key}
                onLayout={e => {
                  tabX.current[t.key] = e.nativeEvent.layout.x;
                  if (on) {
                    scrollToTab(t.key);
                  }
                }}
                onPress={() => { setTab(t.key); setQuery(''); }} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[styles.tab, on && styles.tabOn]}>
                <View style={[styles.tabNo, on && styles.tabNoOn]}><Text style={[styles.tabNoText, on && styles.tabNoTextOn]}>{i + 1}</Text></View>
                <Icon color={on ? colors.onPrimary : colors.textSecondary} size={16} />
                <Text style={[styles.tabText, on && styles.tabTextOn]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {tab === 'employees' ? (
        <FlatList
          data={filtered}
          keyExtractor={e => e.id}
          renderItem={({ item }) => <EmployeeRecord item={item} onOpen={openEmployee} onEdit={editEmployee} />}
          ListHeaderComponent={employeesHeader}
          ListEmptyComponent={
            empLoad.loading || empLoad.error ? (
              <HrStatus loading={empLoad.loading} error={empLoad.error} onRetry={empLoad.reload} />
            ) : (
              <Text style={styles.empty}>No employees match your search.</Text>
            )
          }
          refreshControl={<RefreshControl refreshing={empLoad.refreshing} onRefresh={empLoad.refresh} />}
          contentContainerStyle={listPad}
          showsVerticalScrollIndicator={false}
        />
      ) : tab === 'attendance' ? (
        <FlatList
          data={attRows}
          keyExtractor={r => r.employee.id}
          renderItem={({ item }) => <AttendanceRecord item={item} onOpen={openEmployee} />}
          ListHeaderComponent={attendanceHeader}
          ListEmptyComponent={
            attLoad.loading || attLoad.error ? (
              <HrStatus loading={attLoad.loading} error={attLoad.error} onRetry={attLoad.reload} />
            ) : (
              <Text style={styles.empty}>No records for this filter.</Text>
            )
          }
          refreshControl={<RefreshControl refreshing={attLoad.refreshing} onRefresh={attLoad.refresh} />}
          contentContainerStyle={listPad}
          showsVerticalScrollIndicator={false}
        />
      ) : tab === 'appraisals' ? (
        <AppraisalsTab />
      ) : tab === 'payroll' ? (
        <PayrollTab />
      ) : tab === 'recruitment' ? (
        <RecruitmentTab />
      ) : tab === 'leave' ? (
        <LeaveTab onOpen={openEmployee} />
      ) : (
        <View style={styles.soon}>
          <View style={styles.soonIcon}><ActiveIcon color={colors.primary} size={32} /></View>
          <Text style={styles.soonTitle}>{activeTab.label}</Text>
          <Text style={styles.empty}>This section is not connected to the server yet.</Text>
        </View>
      )}

      <PickerSheet
        visible={!!picker}
        title={picker ? { status: 'Status', department: 'Department', branch: 'Branch' }[picker] : ''}
        options={sheetOptions}
        selected={picker ? filters[picker] : ''}
        onSelect={v => {
          if (picker) {
            setFilters(f => ({ ...f, [picker]: v }));
          }
          setPicker(null);
        }}
        onClose={() => setPicker(null)}
      />
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },
    pressed: { opacity: 0.75 },

    tabBar: { backgroundColor: c.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    tabs: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
    tab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 38, borderRadius: 19, backgroundColor: c.subtleBackground },
    tabOn: { backgroundColor: c.primary },
    tabNo: { width: 18, height: 18, borderRadius: 9, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    tabNoOn: { backgroundColor: 'rgba(255,255,255,0.25)' },
    tabNoText: { fontSize: 10, fontWeight: '800', color: c.primary },
    tabNoTextOn: { color: c.onPrimary },
    tabText: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
    tabTextOn: { color: c.onPrimary, fontWeight: '700' },

    list: { padding: 16, paddingBottom: 32, gap: 12 },
    header: { gap: 12, marginBottom: 2 },

    /* grid stat cards */
    statGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
    stat: { width: '48%', flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16 },
    statIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    statValue: { fontSize: 19, fontWeight: '800' },
    statLabel: { fontSize: 11, fontWeight: '600', color: c.textSecondary },

    search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 8, borderRadius: 24, backgroundColor: c.surface },
    searchBadge: { width: 32, height: 32, borderRadius: 16, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    searchInput: { flex: 1, fontSize: 14, color: c.text, paddingVertical: 0 },
    pills: { gap: 8 },
    pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    pillOn: { backgroundColor: c.primary, borderColor: c.primary },
    pillText: { fontSize: 13, fontWeight: '600' },
    addBtn: { minHeight: 34, paddingHorizontal: 14, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface },
    addText: { fontSize: 13, fontWeight: '800', color: c.primary },
    editBtn: { height: 34, borderRadius: 17, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    editText: { fontSize: 12, fontWeight: '800', color: c.primary, paddingHorizontal: 10 },
    countRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
    countTitle: { fontSize: 16, fontWeight: '800', color: c.text },
    countBadge: { minWidth: 26, height: 22, paddingHorizontal: 8, borderRadius: 11, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    countText: { fontSize: 12, fontWeight: '800', color: c.primarySoftText },

    /* records */
    record: { flexDirection: 'row', borderRadius: 20, backgroundColor: c.surface, overflow: 'hidden' },
    accent: { width: 5 },
    recordBody: { flex: 1, padding: 14, gap: 10 },
    recordTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 15, fontWeight: '800' },
    name: { fontSize: 16, fontWeight: '800', color: c.text },
    tagRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
    tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, backgroundColor: c.primarySoft },
    tagText: { fontSize: 11, fontWeight: '700', color: c.primarySoftText },
    code: { fontSize: 11, color: c.textSecondary, fontWeight: '600' },
    statusPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 26, borderRadius: 13 },
    dot: { width: 6, height: 6, borderRadius: 3 },
    statusText: { fontSize: 11, fontWeight: '800' },
    infoRow: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
    info: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    infoText: { fontSize: 13, fontWeight: '600', color: c.text },
    moneyRow: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 14, backgroundColor: c.subtleBackground },
    moneyLabel: { fontSize: 10, fontWeight: '700', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: 0.3 },
    moneyValue: { fontSize: 13, fontWeight: '800', color: c.text, marginTop: 2 },
    footRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    joined: { fontSize: 11, color: c.textSecondary, fontWeight: '600' },
    actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    roundBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    viewBtn: { paddingHorizontal: 14, height: 34, borderRadius: 17, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    viewText: { fontSize: 12, fontWeight: '800', color: c.onPrimary },

    /* attendance */
    days: { flexDirection: 'row', justifyContent: 'space-between' },
    day: { width: '13%', paddingVertical: 8, borderRadius: 14, alignItems: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    dayOn: { backgroundColor: c.primary, borderColor: c.primary },
    dayWk: { fontSize: 10, fontWeight: '700', color: c.textSecondary },
    dayNo: { fontSize: 16, fontWeight: '800', color: c.text, marginTop: 2 },
    dayOnText: { color: c.onPrimary },
    sumCard: { padding: 14, borderRadius: 20, backgroundColor: c.surface, gap: 12 },
    sumTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    sumDate: { fontSize: 11, fontWeight: '700', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
    sumTitle: { fontSize: 26, fontWeight: '800', color: c.primarySoftText, marginTop: 2 },
    sumOf: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
    clear: { paddingHorizontal: 12, height: 28, borderRadius: 14, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    clearText: { fontSize: 11, fontWeight: '800', color: c.primarySoftText },
    segBar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', gap: 2, backgroundColor: c.mutedChip },
    sumRow: { flexDirection: 'row', gap: 6 },
    sumItem: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 12 },
    sumValue: { fontSize: 20, fontWeight: '800' },
    sumLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
    sumLabel: { fontSize: 11, fontWeight: '600', color: c.textSecondary },
    timeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 14, backgroundColor: c.subtleBackground },
    arrow: { fontSize: 16, color: c.textSecondary },
    hoursBox: { paddingHorizontal: 10, height: 28, borderRadius: 14, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' },
    hoursText: { fontSize: 12, fontWeight: '800' },

    empty: { fontSize: 14, color: c.textSecondary, textAlign: 'center', padding: 24 },
    soon: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
    soonIcon: { width: 72, height: 72, borderRadius: 24, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    soonTitle: { fontSize: 18, fontWeight: '700', color: c.text },
  });

export default memo(HRManagementScreen);
