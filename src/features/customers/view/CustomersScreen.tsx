import React, { ComponentType, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ActivityIndicator, FlatList, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FilterDef, StatItem } from '../../../core/api';
import { CustomersService } from '../service/customersService';
import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import {
  BuildingIcon,
  CheckIcon,
  CloseIcon,
  PhoneIcon,
  TargetIcon,
  UsersIcon,
  WalletIcon,
  CalendarIcon,
} from '../../../shared/icons/Icons';
import { PickerOption, PickerSheet } from '../../../shared/ui/PickerSheet';
import StatCardsRow, { StatCardItem } from '../../../shared/ui/StatCardsRow';
import { IconProps } from '../../../shared/icons/Icons';
import { cardShadow, getTint, Tint } from '../../../shared/ui/tint';
import { initialsOf } from '../../leads/model/leads.utils';
import { ChevronDownIcon, PlusIcon, SearchIcon } from '../../leads/view/components/leadIcons';
import {
  Customer,
  DATE_LABELS,
  DateFilter,
  formatDate,
  paymentOf,
  PAYMENT_LABELS,
  PAYMENT_TINT,
  PaymentStatus,
  rupees,
  SEGMENT_LABELS,
  Segment,
  STATUS_LABELS,
  CustomerStatus,
} from '../model/customers';

type PillKey = 'status' | 'segment' | 'payment' | 'branch' | 'date';

const PILL_ICONS = {
  status: CheckIcon,
  segment: TargetIcon,
  branch: BuildingIcon,
  payment: WalletIcon,
  date: CalendarIcon,
} as const;

const STAT_TINT: Record<string, Tint> = { blue: 'blue', green: 'green', purple: 'purple', amber: 'orange', orange: 'orange', pink: 'pink', red: 'pink' };
const STAT_ICON: Record<string, ComponentType<IconProps>> = { users: UsersIcon, plus: UsersIcon, wallet: WalletIcon, check: CheckIcon };

const call = (phone: string) => {
  Linking.openURL(`tel:${phone}`).catch(() => undefined);
};

/**
 * Customer Management: four count cards, search, five filter chips and one card per customer.
 * "Add Treatment" (top right) records a visit and bill for a customer. List only, no export.
 * Data: GET customers (server paging, search and filters; stat cards + branch options come from the response).
 */
const CustomersScreen = ({ navigation }: ScreenProps<'Customers'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<Customer[]>([]);
  const [stats, setStats] = useState<StatItem[]>([]);
  const [filterDefs, setFilterDefs] = useState<FilterDef[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'' | CustomerStatus>('');
  const [segment, setSegment] = useState<'' | Segment>('');
  const [branch, setBranch] = useState('');
  const [payment, setPayment] = useState<'' | PaymentStatus>('');
  const [dateF, setDateF] = useState<DateFilter>('all');
  const [picker, setPicker] = useState<PillKey | null>(null);
  const [search, setSearch] = useState('');

  // debounce the search box so we do not call the API on every key
  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 400);
    return () => clearTimeout(t);
  }, [query]);

  const params = useMemo(
    () => ({ search, status, segment, payment, branch, date: dateF }),
    [search, status, segment, payment, branch, dateF],
  );
  const ctrlRef = useRef<AbortController | null>(null);

  // GET customers (apiClient logs the request in __DEV__)
  const load = useCallback(
    async (pageNo: number, mode: 'initial' | 'refresh' | 'more') => {
      ctrlRef.current?.abort();
      const ctrl = new AbortController();
      ctrlRef.current = ctrl;
      setError(null);
      if (mode === 'initial') {
        setLoading(true);
      } else if (mode === 'refresh') {
        setRefreshing(true);
      } else {
        setLoadingMore(true);
      }
      try {
        const res = await CustomersService.list({ ...params, page: pageNo, perPage: 20 }, ctrl.signal);
        setItems(prev => (mode === 'more' ? [...prev, ...res.items] : res.items));
        setPage(res.pagination?.page ?? pageNo);
        setHasMore(!!res.pagination?.hasMore);
        setTotal(res.pagination?.total ?? res.items.length);
        if (res.stats) {
          setStats(res.stats);
        }
        if (res.filters) {
          setFilterDefs(res.filters);
        }
      } catch (e) {
        if ((e as { isCancelled?: boolean })?.isCancelled || ctrl.signal.aborted) {
          return;
        }
        setError(e instanceof Error ? e.message : 'Could not load customers.');
      } finally {
        if (!ctrl.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [params],
  );

  // reload when a filter changes and whenever the screen is shown again
  useFocusEffect(
    useCallback(() => {
      load(1, 'initial');
      return () => ctrlRef.current?.abort();
    }, [load]),
  );

  const onEnd = useCallback(() => {
    if (hasMore && !loading && !loadingMore && !refreshing && !error) {
      load(page + 1, 'more');
    }
  }, [hasMore, loading, loadingMore, refreshing, error, page, load]);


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

  // count cards come straight from the server response
  const cards: StatCardItem[] = useMemo(
    () =>
      stats.map(st => ({
        key: st.key,
        label: st.label.toUpperCase(),
        value: `${st.value ?? '-'}`,
        hint: '',
        tint: STAT_TINT[st.tone ?? ''] ?? 'primary',
        Icon: STAT_ICON[st.icon ?? ''] ?? CheckIcon,
      })),
    [stats],
  );

  const branchOptions = useMemo(
    () => (filterDefs.find(f => f.key === 'branch')?.options ?? []).filter(o => o.value && o.value !== 'all'),
    [filterDefs],
  );

  const hasFilters = !!(query || status || segment || payment || branch || dateF !== 'all');
  const clear = () => {
    setQuery('');
    setStatus('');
    setSegment('');
    setBranch('');
    setPayment('');
    setDateF('all');
  };

  const sheet = useMemo(() => {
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
      case 'payment':
        return {
          title: 'Payment',
          options: [{ value: '', label: 'All Payment' }, ...(Object.keys(PAYMENT_LABELS) as PaymentStatus[]).map(k => ({ value: k, label: PAYMENT_LABELS[k] }))],
          selected: payment as string,
        };
      case 'branch':
        return {
          title: 'Branch',
          options: [{ value: '', label: 'All Branch' }, ...branchOptions.map(o => ({ value: o.value, label: o.label }))] as PickerOption[],
          selected: branch,
        };
      case 'date':
        return {
          title: 'Last visit',
          options: (Object.keys(DATE_LABELS) as DateFilter[]).map(k => ({ value: k, label: DATE_LABELS[k] })),
          selected: dateF as string,
        };
      default:
        return null;
    }
  }, [picker, status, segment, payment, branch, branchOptions, dateF]);

  const onPick = (value: string) => {
    switch (picker) {
      case 'status':
        return setStatus(value as '' | CustomerStatus);
      case 'segment':
        return setSegment(value as '' | Segment);
      case 'branch':
        return setBranch(value);
      case 'payment':
        return setPayment(value as '' | PaymentStatus);
      case 'date':
        return setDateF((value || 'all') as DateFilter);
    }
  };

  const pills: { key: PillKey; label: string; active: boolean }[] = [
    { key: 'status', label: status ? STATUS_LABELS[status] : 'All Status', active: !!status },
    { key: 'segment', label: segment ? SEGMENT_LABELS[segment] : 'All Segment', active: !!segment },
    { key: 'payment', label: payment ? PAYMENT_LABELS[payment] : 'All Payment', active: !!payment },
    ...(branchOptions.length
      ? [{ key: 'branch' as PillKey, label: branchOptions.find(o => o.value === branch)?.label ?? 'All Branch', active: !!branch }]
      : []),
    { key: 'date', label: DATE_LABELS[dateF], active: dateF !== 'all' },
  ];

  const header = (
    <View style={styles.header}>
      {cards.length ? <StatCardsRow cards={cards} /> : null}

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
          {total} {total === 1 ? 'customer' : 'customers'}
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
        data={items}
        keyExtractor={c => c.id}
        renderItem={renderItem}
        ListHeaderComponent={header}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(1, 'refresh')} />}
        onEndReached={onEnd}
        onEndReachedThreshold={0.4}
        ListFooterComponent={loadingMore ? <ActivityIndicator style={styles.more} color={colors.primary} /> : undefined}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              {loading ? 'Loading customers...' : error ? 'Could not load customers' : 'No customers found'}
            </Text>
            <Text style={styles.emptyText}>
              {loading ? 'Please wait.' : error ? error : 'Try another search or filter.'}
            </Text>
            {error && !loading ? (
              <Pressable onPress={() => load(1, 'initial')} accessibilityRole="button" style={({ pressed }) => [styles.retry, pressed && styles.pressed]}>
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            ) : null}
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
            {item.id} · {SEGMENT_LABELS[item.segment] ?? '-'}
          </Text>
        </View>
        <View style={[styles.status, { backgroundColor: active ? colors.successSoft : colors.mutedChip }]}>
          <Text style={[styles.statusText, { color: active ? colors.successText : colors.textSecondary }]}>
            {STATUS_LABELS[item.status] ?? '-'}
          </Text>
        </View>
      </View>

      <View style={styles.details}>
        <Detail label="Contact" value={`+91 ${item.phone}`} />
        <Detail label="Branch" value={item.branch || '-'} />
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

    more: { paddingVertical: 16 },
    retry: { marginTop: 10, paddingHorizontal: 22, paddingVertical: 9, borderRadius: 18, backgroundColor: c.primary },
    retryText: { fontSize: 13, fontWeight: '800', color: c.buttonText },
    empty: { alignItems: 'center', gap: 6, paddingVertical: 48, paddingHorizontal: 32 },
    emptyTitle: { fontSize: 16, fontWeight: '800', color: c.text },
    emptyText: { fontSize: 13, color: c.textSecondary, textAlign: 'center' },
  });

export default memo(CustomersScreen);
