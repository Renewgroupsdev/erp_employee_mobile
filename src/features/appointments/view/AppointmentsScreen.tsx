import React, { memo, useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { FlatList, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import {
  BuildingIcon,
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  PhoneIcon,
  RefreshIcon,
} from '../../../shared/icons/Icons';
import { PickerOption, PickerSheet } from '../../../shared/ui/PickerSheet';
import StatCardsRow, { StatCardItem } from '../../../shared/ui/StatCardsRow';
import { cardShadow, getTint } from '../../../shared/ui/tint';
import { ChevronDownIcon, PlusIcon, SearchIcon } from '../../leads/view/components/leadIcons';
import { initialsOf } from '../../leads/model/leads.utils';
import {
  addDays,
  Appointment,
  BRANCHES,
  FRANCHISES,
  AppointmentStatus,
  dateKey,
  formatTime,
  fromKey,
  sortByTime,
  STATUS_LABELS,
  STATUS_TINT,
  useAppointments,
} from '../model/appointments';


type StatusFilter = '' | AppointmentStatus;
type DateFilter = 'all' | 'today' | 'tomorrow' | 'week' | 'past';
type PillKey = 'status' | 'branch' | 'date';

const DATE_LABELS: Record<DateFilter, string> = {
  all: 'All Dates',
  today: 'Today',
  tomorrow: 'Tomorrow',
  week: 'Next 7 days',
  past: 'Past',
};
const ALL_BRANCHES: readonly string[] = [...BRANCHES, ...FRANCHISES];

const inDate = (key: string, f: DateFilter, today: string) => {
  switch (f) {
    case 'today':
      return key === today;
    case 'tomorrow':
      return key === dateKey(addDays(fromKey(today), 1));
    case 'week':
      return key >= today && key <= dateKey(addDays(fromKey(today), 7));
    case 'past':
      return key < today;
    default:
      return true;
  }
};

const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;


const call = (phone: string) => {
  Linking.openURL(`tel:${phone}`).catch(() => undefined);
};

/**
 * Appointments: count cards, search and status chips.
 * Calendar = a week strip + that day's visits. List = every visit in order. No export.
 */
const AppointmentsScreen = ({ navigation }: ScreenProps<'Appointments'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const all = useAppointments();

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('');
  const [branch, setBranch] = useState('');
  const [dateF, setDateF] = useState<DateFilter>('all');
  const [picker, setPicker] = useState<PillKey | null>(null);

  const todayKey = dateKey(new Date());

  const cards: StatCardItem[] = useMemo(() => {
    const converted = all.filter(a => a.status === 'converted').length;
    const percent = all.length ? Math.round((converted / all.length) * 100) : 0;
    const live = all.filter(a => a.status === 'consultation' || a.status === 'awaitingTerms').length;
    return [
      { key: 'today', label: "TODAY'S", value: `${all.filter(a => a.date === todayKey && a.status !== 'cancelled').length}`, hint: 'Visits booked for today', tint: 'primary', Icon: CalendarIcon },
      { key: 'sched', label: 'SCHEDULED', value: `${all.filter(a => a.status === 'scheduled').length}`, hint: 'Waiting for consultation', tint: 'blue', Icon: ClockIcon },
      { key: 'prog', label: 'IN PROGRESS', value: `${live}`, hint: 'Consultation / terms / invoice', tint: 'orange', Icon: RefreshIcon },
      { key: 'conv', label: 'CONVERTED', value: `${converted}`, hint: `${percent}% of appointments`, tint: 'green', Icon: CheckIcon },
    ];
  }, [all, todayKey]);

  const data = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = all.filter(
      a =>
        (!status || a.status === status) &&
        (!branch || a.branch === branch) &&
        inDate(a.date, dateF, todayKey) &&
        (!q || a.name.toLowerCase().includes(q) || a.phone.includes(q) || a.id.toLowerCase().includes(q)),
    );
    return sortByTime(base);
  }, [all, query, status, branch, dateF, todayKey]);

  const openAdd = useCallback(() => navigation.navigate('AddAppointment'), [navigation]);

  // "Add Appointment" lives in the navigation header (top right)
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          onPress={openAdd}
          accessibilityRole="button"
          accessibilityLabel="Add appointment"
          style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
        >
          <PlusIcon color={colors.primary} size={15} strokeWidth={2.8} />
          <Text style={styles.addText}>Add</Text>
        </Pressable>
      ),
    });
  }, [navigation, openAdd, styles, colors.primary]);

  const sheet = useMemo(() => {
    switch (picker) {
      case 'status':
        return {
          title: 'Status',
          options: [
            { value: '', label: 'All Status' },
            ...(Object.keys(STATUS_LABELS) as AppointmentStatus[]).map(k => ({ value: k, label: STATUS_LABELS[k] })),
          ] as PickerOption[],
          selected: status as string,
        };
      case 'branch':
        return {
          title: 'Branch',
          options: [{ value: '', label: 'All Branch' }, ...ALL_BRANCHES.map(b => ({ value: b, label: b }))],
          selected: branch,
        };
      case 'date':
        return {
          title: 'Dates',
          options: (Object.keys(DATE_LABELS) as DateFilter[]).map(k => ({ value: k, label: DATE_LABELS[k] })),
          selected: dateF as string,
        };
      default:
        return null;
    }
  }, [picker, status, branch, dateF]);

  const onPick = (value: string) => {
    if (picker === 'status') {
      setStatus(value as StatusFilter);
    } else if (picker === 'branch') {
      setBranch(value);
    } else if (picker === 'date') {
      setDateF((value || 'all') as DateFilter);
    }
  };

  const pills: { key: PillKey; label: string; active: boolean; Icon: typeof CheckIcon }[] = [
    { key: 'status', label: status ? STATUS_LABELS[status] : 'All Status', active: !!status, Icon: CheckIcon },
    { key: 'branch', label: branch || 'All Branch', active: !!branch, Icon: BuildingIcon },
    { key: 'date', label: DATE_LABELS[dateF], active: dateF !== 'all', Icon: CalendarIcon },
  ];
  const renderItem = useCallback(
    ({ item }: { item: Appointment }) => <AppointmentCard item={item} />,
    [],
  );

  const header = (
    <View style={styles.headerWrap}>
      <StatCardsRow cards={cards} />

      <View style={[styles.search, cardShadow(colors, isDark, true)]}>
        <View style={styles.searchBadge}>
          <SearchIcon color={colors.primary} size={17} />
        </View>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search customer, phone or ID"
          placeholderTextColor={colors.placeholder}
          style={styles.searchInput}
          returnKeyType="search"
          autoCorrect={false}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
            <CloseIcon color={colors.textSecondary} size={18} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
        {pills.map(p => (
          <Pressable
            key={p.key}
            onPress={() => setPicker(p.key)}
            accessibilityRole="button"
            accessibilityLabel={`Filter: ${p.label}`}
            style={({ pressed }) => [styles.pill, p.active ? styles.pillActive : cardShadow(colors, isDark, false), pressed && styles.pressed]}
          >
            <p.Icon color={p.active ? colors.buttonText : colors.primary} size={15} />
            <Text style={[styles.pillText2, p.active && styles.pillTextActive]} numberOfLines={1}>
              {p.label}
            </Text>
            <ChevronDownIcon color={p.active ? colors.buttonText : colors.textSecondary} size={14} />
          </Pressable>
        ))}
      </ScrollView>

    </View>
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={data}
        keyExtractor={a => a.id}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              No appointments found
            </Text>
            <Text style={styles.emptyText}>Tap "Add" at the top to book a free slot.</Text>
          </View>
        }
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />

      {sheet && picker ? (
        <PickerSheet visible title={sheet.title} options={sheet.options} selected={sheet.selected} onSelect={onPick} onClose={() => setPicker(null)} />
      ) : null}
    </View>
  );
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const Detail = memo(({ label, value }: { label: string; value: string }) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.detail}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
});

/** One appointment: who and status on top, four clear details, then payment and Call */
const AppointmentCard = memo(({ item }: { item: Appointment }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const tint = getTint(colors, STATUS_TINT[item.status]);
  const d = fromKey(item.date);
  const paid = item.payment === 'paid';

  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={styles.cardTop}>
        <View style={[styles.avatar, { backgroundColor: tint.bg }]}>
          <Text style={[styles.avatarText, { color: tint.fg }]}>{initialsOf(item.name)}</Text>
        </View>
        <View style={styles.nameBox}>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.sub}>
            {item.id} · +91 {item.phone}
          </Text>
        </View>
        <View style={[styles.status, { backgroundColor: tint.bg }]}>
          <Text style={[styles.statusText, { color: tint.fg }]}>{STATUS_LABELS[item.status]}</Text>
        </View>
      </View>

      <View style={styles.details}>
        <Detail label="Date & time" value={`${`${d.getDate()}`.padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${formatTime(item.time)}`} />
        <Detail label="Treatment" value={item.treatment ?? 'Consultation'} />
        <Detail label="Branch" value={item.branch} />
        <Detail label="Doctor" value={item.doctor} />
      </View>

      <View style={styles.cardBottom}>
        <View style={[styles.payment, { backgroundColor: paid ? colors.successSoft : colors.mutedChip }]}>
          <Text style={[styles.paymentText, { color: paid ? colors.successText : colors.textSecondary }]}>
            {paid ? 'Paid' : 'Payment pending'}
            {item.amount ? `  ·  ${rupees(item.amount)}` : ''}
          </Text>
        </View>
        <Pressable
          onPress={() => call(item.phone)}
          accessibilityRole="button"
          accessibilityLabel={`Call ${item.name}`}
          style={({ pressed }) => [styles.callBtn, { backgroundColor: colors.successSoft }, pressed && styles.pressed]}
        >
          <PhoneIcon color={colors.successText} size={16} />
          <Text style={[styles.callText, { color: colors.successText }]}>Call</Text>
        </Pressable>
      </View>
    </View>
  );
});

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    list: { gap: 16 },
    headerWrap: { gap: 14, paddingTop: 14, paddingBottom: 4 },

    card: {
      marginHorizontal: 16,
      borderRadius: 22,
      padding: 18,
      gap: 18,
      backgroundColor: c.card,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
    },
    cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 15, fontWeight: '800' },
    nameBox: { flex: 1, gap: 3 },
    name: { fontSize: 16.5, fontWeight: '800', color: c.text },
    sub: { fontSize: 12.5, color: c.textSecondary },
    status: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
    statusText: { fontSize: 12, fontWeight: '800' },
    details: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      rowGap: 16,
      columnGap: 12,
      padding: 14,
      borderRadius: 16,
      backgroundColor: c.mutedChip,
    },
    detail: { width: '47%', gap: 3 },
    detailLabel: { fontSize: 11.5, fontWeight: '600', color: c.textSecondary },
    detailValue: { fontSize: 14, fontWeight: '800', color: c.text },
    cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    payment: { flexShrink: 1, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
    paymentText: { fontSize: 12.5, fontWeight: '800' },
    callBtn: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 40, paddingHorizontal: 18, borderRadius: 20 },
    callText: { fontSize: 14, fontWeight: '800' },

    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      height: 40,
      maxWidth: 200,
      paddingHorizontal: 14,
      borderRadius: 20,
      backgroundColor: c.surface,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
    },
    pillActive: { backgroundColor: c.primary },
    pillText2: { flexShrink: 1, fontSize: 13, fontWeight: '700', color: c.text },

    empty: { alignItems: 'center', gap: 6, paddingVertical: 40, paddingHorizontal: 32 },
    emptyTitle: { fontSize: 16, fontWeight: '800', color: c.text },
    emptyText: { fontSize: 13, color: c.textSecondary, textAlign: 'center' },

    addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 14, borderRadius: 17, backgroundColor: c.surface },
    addText: { fontSize: 13, fontWeight: '800', color: c.primary },
    search: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      height: 52,
      marginHorizontal: 16,
      paddingLeft: 8,
      paddingRight: 16,
      borderRadius: 26,
      backgroundColor: c.surface,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
    },
    searchBadge: { width: 36, height: 36, borderRadius: 18, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    searchInput: { flex: 1, fontSize: 14.5, color: c.text, paddingVertical: 0 },
    pills: { gap: 10, paddingHorizontal: 16, paddingVertical: 6 },
    pillTextActive: { color: c.buttonText },
    pressed: { opacity: 0.9, transform: [{ scale: 0.97 }] },
  });

export default memo(AppointmentsScreen);
