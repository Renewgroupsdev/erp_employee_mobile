import React, { memo, useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ActivityIndicator, FlatList, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ListQuery } from '../../../core/api';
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
  AppointmentStatus,
  dateKey,
  formatTime,
  fromKey,
  sortByTime,
  STATUS_LABELS,
  STATUS_TINT,
} from '../model/appointments';
import { useAppointmentList } from '../service/useAppointmentList';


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

/** Date pill -> server filter (date / from / to, YYYY-MM-DD) */
const dateParams = (f: DateFilter, today: string): ListQuery => {
  switch (f) {
    case 'today':
      return { date: today };
    case 'tomorrow':
      return { date: dateKey(addDays(fromKey(today), 1)) };
    case 'week':
      return { from: today, to: dateKey(addDays(fromKey(today), 7)) };
    case 'past':
      return { to: dateKey(addDays(fromKey(today), -1)) };
    default:
      return {};
  }
};

const CARD_TINTS: StatCardItem['tint'][] = ['primary', 'blue', 'orange', 'green'];
const CARD_ICONS = [CalendarIcon, ClockIcon, RefreshIcon, CheckIcon];

const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;


const call = (phone: string) => {
  Linking.openURL(`tel:${phone}`).catch(() => undefined);
};

/**
 * Appointments: count cards, search and status chips.
 * Calendar = a week strip + that day's visits. List = every visit in order. No export.
 */
const AppointmentsScreen = ({ navigation, route }: ScreenProps<'Appointments'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('');
  const [branch, setBranch] = useState('');
  const [dateF, setDateF] = useState<DateFilter>(route.params?.today ? 'today' : 'all');
  const [picker, setPicker] = useState<PillKey | null>(null);
  const [search, setSearch] = useState('');

  const todayKey = dateKey(new Date());

  // Debounce the search box, then let the server filter (GET appointments?search=)
  React.useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 400);
    return () => clearTimeout(t);
  }, [query]);

  const listQuery = useMemo<ListQuery>(
    () => ({ search, status, branch, ...dateParams(dateF, todayKey) }),
    [search, status, branch, dateF, todayKey],
  );
  const { items: all, stats, filters, loading, error, reload } = useAppointmentList(listQuery);
  const branchOptions = React.useMemo(() => filters.find(f => f.key === 'branch')?.options ?? [], [filters]);

  // Hit the API again every time the screen is opened (e.g. after booking one)
  const first = React.useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false;
        return;
      }
      reload();
    }, [reload]),
  );

  // Count cards come from the server (stats of GET appointments); none sent = no cards
  const cards: StatCardItem[] = useMemo(
    () =>
      stats.map((st, i) => ({
        key: st.key,
        label: st.label.toUpperCase(),
        value: `${st.value}`,
        hint: '',
        tint: CARD_TINTS[i % CARD_TINTS.length],
        Icon: CARD_ICONS[i % CARD_ICONS.length],
      })),
    [stats],
  );

  const data = useMemo(() => sortByTime(all), [all]);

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
          options: [{ value: '', label: 'All Branch' }, ...branchOptions.map(b => ({ value: b.value, label: b.label }))],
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
  }, [picker, status, branch, dateF, branchOptions]);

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
    ...(branchOptions.length > 0
      ? [{ key: 'branch' as PillKey, label: branchOptions.find(b => b.value === branch)?.label ?? 'All Branch', active: !!branch, Icon: BuildingIcon }]
      : []),
    { key: 'date', label: DATE_LABELS[dateF], active: dateF !== 'all', Icon: CalendarIcon },
  ];
  const renderItem = useCallback(
    ({ item }: { item: Appointment }) => (
      <AppointmentCard
        item={item}
        onEdit={a => navigation.navigate('AddAppointment', { appointmentId: a.id })}
        onConsult={a => navigation.navigate('Consultation', { appointmentId: a.id })}
      />
    ),
    [navigation],
  );

  const header = (
    <View style={styles.headerWrap}>
      {cards.length > 0 ? <StatCardsRow cards={cards} /> : null}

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
        refreshControl={<RefreshControl refreshing={loading && all.length > 0} onRefresh={reload} />}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.primary} style={styles.empty} />
          ) : error ? (
            <Pressable style={styles.empty} onPress={reload} accessibilityRole="button">
              <Text style={styles.emptyTitle}>Could not load appointments</Text>
              <Text style={styles.emptyText}>{error} Tap to retry.</Text>
            </Pressable>
          ) : (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>No appointments found</Text>
              <Text style={styles.emptyText}>Pull down to refresh, or tap "Add" at the top to book a slot.</Text>
            </View>
          )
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
const AppointmentCard = memo(({ item, onEdit, onConsult }: { item: Appointment; onEdit: (a: Appointment) => void; onConsult: (a: Appointment) => void }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const tint = getTint(colors, STATUS_TINT[item.status] ?? 'blue');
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
          <Text style={[styles.statusText, { color: tint.fg }]}>{STATUS_LABELS[item.status] ?? item.status}</Text>
        </View>
      </View>

      <View style={styles.details}>
        <Detail label="Date & time" value={`${`${d.getDate()}`.padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${formatTime(item.time)}`} />
        <Detail label="Treatment" value={item.treatment || '-'} />
        <Detail label="Branch" value={item.branch || '-'} />
        <Detail label="Doctor" value={item.doctor || '-'} />
      </View>

      <View style={styles.cardBottom}>
        {item.payment ? (<View style={[styles.payment, { backgroundColor: paid ? colors.successSoft : colors.mutedChip }]}>
          <Text style={[styles.paymentText, { color: paid ? colors.successText : colors.textSecondary }]}>
            {paid ? 'Paid' : 'Payment pending'}
            {item.amount ? `  ·  ${rupees(item.amount)}` : ''}
          </Text>
        </View>) : <View />}
        <View style={styles.rowBtns}>
          {item.status !== 'cancelled' ? (
            <Pressable
              onPress={() => onConsult(item)}
              accessibilityRole="button"
              accessibilityLabel={`Consultation of ${item.name}`}
              style={({ pressed }) => [styles.callBtn, { backgroundColor: colors.primarySoft }, pressed && styles.pressed]}
            >
              <Text style={[styles.callText, { color: colors.primarySoftText }]}>{item.status === 'scheduled' ? 'Start' : 'Consultation'}</Text>
            </Pressable>
          ) : null}
          {item.status === 'scheduled' ? (
            <Pressable
              onPress={() => onEdit(item)}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${item.name}`}
              style={({ pressed }) => [styles.callBtn, { backgroundColor: colors.tintPurpleBg }, pressed && styles.pressed]}
            >
              <Text style={[styles.callText, { color: colors.tintPurple }]}>Edit</Text>
            </Pressable>
          ) : null}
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
    rowBtns: { flexDirection: 'row', gap: 8 },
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
