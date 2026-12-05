import React, { memo, useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { FlatList, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import {
  BuildingIcon,
  CheckIcon,
  CloseIcon,
  PhoneIcon,
  StethoscopeIcon,
  TargetIcon,
  UsersIcon,
  WalletIcon,
  CalendarIcon,
} from '../../../shared/icons/Icons';
import { PickerOption, PickerSheet } from '../../../shared/ui/PickerSheet';
import StatCardsRow, { StatCardItem } from '../../../shared/ui/StatCardsRow';
import { cardShadow, getTint } from '../../../shared/ui/tint';
import { initialsOf } from '../../leads/model/leads.utils';
import { ChevronDownIcon, PlusIcon, SearchIcon } from '../../leads/view/components/leadIcons';
import {
  BRANCHES,
  Customer,
  DATE_LABELS,
  DateFilter,
  formatDate,
  inDateFilter,
  isThisMonth,
  paymentOf,
  PAYMENT_LABELS,
  PAYMENT_TINT,
  rupees,
  SEGMENT_LABELS,
  Segment,
  SERVICES,
  STATUS_LABELS,
  CustomerStatus,
  useCustomers,
} from '../model/customers';

type PillKey = 'status' | 'segment' | 'branch' | 'service' | 'date';

const PILL_ICONS = {
  status: CheckIcon,
  segment: TargetIcon,
  branch: BuildingIcon,
  service: StethoscopeIcon,
  date: CalendarIcon,
} as const;

const call = (phone: string) => {
  Linking.openURL(`tel:${phone}`).catch(() => undefined);
};

/**
 * Customer Management: four count cards, search, five filter chips and one card per customer.
 * "Add Treatment" (top right) records a visit and bill for a customer. List only, no export.
 * Data is a mock store (model/customers.ts) until the API exists.
 */
const CustomersScreen = ({ navigation }: ScreenProps<'Customers'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const all = useCustomers();

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'' | CustomerStatus>('');
  const [segment, setSegment] = useState<'' | Segment>('');
  const [branch, setBranch] = useState('');
  const [service, setService] = useState('');
  const [dateF, setDateF] = useState<DateFilter>('all');
  const [picker, setPicker] = useState<PillKey | null>(null);

  const openAdd = useCallback(() => navigation.navigate('AddTreatment'), [navigation]);

  // "Add Treatment" lives in the navigation header (top right)
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          onPress={openAdd}
          accessibilityRole="button"
          accessibilityLabel="Add treatment"
          style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
        >
          <PlusIcon color={colors.primary} size={15} strokeWidth={2.8} />
          <Text style={styles.addText}>Add Treatment</Text>
        </Pressable>
      ),
    });
  }, [navigation, openAdd, styles, colors.primary]);

  const cards: StatCardItem[] = useMemo(() => {
    const active = all.filter(c => c.status === 'active').length;
    const avg = all.length ? all.reduce((sum, c) => sum + c.totalAmount, 0) / all.length : 0;
    return [
      { key: 'total', label: 'TOTAL CUSTOMERS', value: `${all.length}`, hint: 'Across all branches', tint: 'blue', Icon: UsersIcon },
      { key: 'new', label: 'NEW THIS MONTH', value: `${all.filter(c => isThisMonth(c.joined)).length}`, hint: 'Recently onboarded', tint: 'green', Icon: UsersIcon },
      { key: 'active', label: 'ACTIVE CUSTOMERS', value: `${active}`, hint: `${all.length ? Math.round((active / all.length) * 100) : 0}% of base`, tint: 'primary', Icon: CheckIcon },
      { key: 'avg', label: 'AVG. TOTAL AMOUNT', value: rupees(Math.round(avg * 100) / 100), hint: 'Per customer', tint: 'orange', Icon: WalletIcon },
    ];
  }, [all]);

  const data = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter(
      c =>
        (!status || c.status === status) &&
        (!segment || c.segment === segment) &&
        (!branch || c.branch === branch) &&
        (!service || c.preferredService === service) &&
        inDateFilter(c.lastVisit, dateF) &&
        (!q ||
          c.name.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          c.id.toLowerCase().includes(q) ||
          (c.email ?? '').toLowerCase().includes(q)),
    );
  }, [all, query, status, segment, branch, service, dateF]);

  const hasFilters = !!(query || status || segment || branch || service || dateF !== 'all');
  const clear = () => {
    setQuery('');
    setStatus('');
    setSegment('');
    setBranch('');
    setService('');
    setDateF('all');
  };

  const sheet = useMemo(() => {
    const names = (all_: string, list: readonly string[]): PickerOption[] => [
      { value: '', label: all_ },
      ...list.map(v => ({ value: v, label: v })),
    ];
    switch (picker) {
      case 'status':
        return {
          title: 'Status',
          options: [{ value: '', label: 'All Status' }, ...(Object.keys(STATUS_LABELS) as CustomerStatus[]).map(k => ({ value: k, label: STATUS_LABELS[k] }))],
          selected: status as string,
        };
      case 'segment':
        return {
          title: 'Segment',
          options: [{ value: '', label: 'All Segment' }, ...(Object.keys(SEGMENT_LABELS) as Segment[]).map(k => ({ value: k, label: SEGMENT_LABELS[k] }))],
          selected: segment as string,
        };
      case 'branch':
        return { title: 'Branch', options: names('All Branch', BRANCHES), selected: branch };
      case 'service':
        return { title: 'Preferred Service', options: names('All Preferred Service', SERVICES), selected: service };
      case 'date':
        return {
          title: 'Last visit',
          options: (Object.keys(DATE_LABELS) as DateFilter[]).map(k => ({ value: k, label: DATE_LABELS[k] })),
          selected: dateF as string,
        };
      default:
        return null;
    }
  }, [picker, status, segment, branch, service, dateF]);

  const onPick = (value: string) => {
    switch (picker) {
      case 'status':
        return setStatus(value as '' | CustomerStatus);
      case 'segment':
        return setSegment(value as '' | Segment);
      case 'branch':
        return setBranch(value);
      case 'service':
        return setService(value);
      case 'date':
        return setDateF((value || 'all') as DateFilter);
    }
  };

  const pills: { key: PillKey; label: string; active: boolean }[] = [
    { key: 'status', label: status ? STATUS_LABELS[status] : 'All Status', active: !!status },
    { key: 'segment', label: segment ? SEGMENT_LABELS[segment] : 'All Segment', active: !!segment },
    { key: 'branch', label: branch || 'All Branch', active: !!branch },
    { key: 'service', label: service || 'All Services', active: !!service },
    { key: 'date', label: DATE_LABELS[dateF], active: dateF !== 'all' },
  ];

  const header = (
    <View style={styles.header}>
      <StatCardsRow cards={cards} />

      <View style={[styles.search, cardShadow(colors, isDark, true)]}>
        <View style={styles.searchBadge}>
          <SearchIcon color={colors.primary} size={17} />
        </View>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search by name, phone or email"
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
        {pills.map(p => {
          const Icon = PILL_ICONS[p.key];
          return (
            <Pressable
              key={p.key}
              onPress={() => setPicker(p.key)}
              accessibilityRole="button"
              accessibilityLabel={`Filter: ${p.label}`}
              style={({ pressed }) => [styles.pill, p.active ? styles.pillActive : cardShadow(colors, isDark, false), pressed && styles.pressed]}
            >
              <Icon color={p.active ? colors.buttonText : colors.primary} size={15} />
              <Text style={[styles.pillText, p.active && styles.pillTextActive]} numberOfLines={1}>
                {p.label}
              </Text>
              <ChevronDownIcon color={p.active ? colors.buttonText : colors.textSecondary} size={14} />
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.countRow}>
        <Text style={styles.count}>
          {data.length} {data.length === 1 ? 'customer' : 'customers'}
        </Text>
        {hasFilters ? (
          <Pressable onPress={clear} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.clear}>Clear filters</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  const renderItem = useCallback(({ item }: { item: Customer }) => <CustomerCard item={item} />, []);

  return (
    <View style={styles.screen}>
      <FlatList
        data={data}
        keyExtractor={c => c.id}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No customers found</Text>
            <Text style={styles.emptyText}>Try another search or filter.</Text>
          </View>
        }
        ItemSeparatorComponent={Gap}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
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

const Detail = memo(({ label, value, strong }: { label: string; value: string; strong?: boolean }) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.detail}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, strong && styles.detailStrong]} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
});

const CustomerCard = memo(({ item }: { item: Customer }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const pay = paymentOf(item);
  const payTint = getTint(colors, PAYMENT_TINT[pay]);
  const active = item.status === 'active';

  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={styles.cardTop}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initialsOf(item.name)}</Text>
        </View>
        <View style={styles.nameBox}>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.sub}>
            {item.id} · {SEGMENT_LABELS[item.segment]}
          </Text>
        </View>
        <View style={[styles.status, { backgroundColor: active ? colors.successSoft : colors.mutedChip }]}>
          <Text style={[styles.statusText, { color: active ? colors.successText : colors.textSecondary }]}>
            {STATUS_LABELS[item.status]}
          </Text>
        </View>
      </View>

      <View style={styles.details}>
        <Detail label="Contact" value={`+91 ${item.phone}`} />
        <Detail label="Branch" value={item.branch} />
        <Detail label="Visits" value={`${item.visits}`} />
        <Detail label="Last visit" value={formatDate(item.lastVisit)} />
        <Detail label="Total amount" value={rupees(item.totalAmount)} strong />
        <Detail label="Balance amount" value={rupees(item.balanceAmount)} strong />
      </View>

      <View style={styles.cardBottom}>
        <View style={[styles.payment, { backgroundColor: payTint.bg }]}>
          <Text style={[styles.paymentText, { color: payTint.fg }]}>{PAYMENT_LABELS[pay]}</Text>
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

const gapStyle = { height: 16 };
const Gap = () => <View style={gapStyle} />;


const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    header: { gap: 14, paddingTop: 12, paddingBottom: 16 },
    pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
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
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      height: 40,
      maxWidth: 220,
      paddingHorizontal: 14,
      borderRadius: 20,
      backgroundColor: c.surface,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
    },
    pillActive: { backgroundColor: c.primary },
    pillText: { flexShrink: 1, fontSize: 13, fontWeight: '700', color: c.text },
    pillTextActive: { color: c.buttonText },
    countRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20 },
    count: { fontSize: 12, color: c.textSecondary },
    clear: { fontSize: 12, fontWeight: '700', color: c.primary },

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
    avatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
    avatarText: { fontSize: 15, fontWeight: '800', color: c.primarySoftText },
    nameBox: { flex: 1, gap: 3 },
    name: { fontSize: 16.5, fontWeight: '800', color: c.text },
    sub: { fontSize: 12.5, color: c.textSecondary },
    status: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
    statusText: { fontSize: 12, fontWeight: '800' },
    details: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16, columnGap: 12, padding: 14, borderRadius: 16, backgroundColor: c.mutedChip },
    detail: { width: '47%', gap: 3 },
    detailLabel: { fontSize: 11.5, fontWeight: '600', color: c.textSecondary },
    detailValue: { fontSize: 14, fontWeight: '700', color: c.text },
    detailStrong: { fontWeight: '800' },
    cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    payment: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
    paymentText: { fontSize: 12.5, fontWeight: '800' },
    callBtn: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 40, paddingHorizontal: 18, borderRadius: 20 },
    callText: { fontSize: 14, fontWeight: '800' },

    empty: { alignItems: 'center', gap: 6, paddingVertical: 48, paddingHorizontal: 32 },
    emptyTitle: { fontSize: 16, fontWeight: '800', color: c.text },
    emptyText: { fontSize: 13, color: c.textSecondary, textAlign: 'center' },
  });

export default memo(CustomersScreen);
