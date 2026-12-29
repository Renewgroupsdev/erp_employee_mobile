import React, { memo, useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import {
  AlertIcon,
  BuildingIcon,
  CalendarIcon,
  CheckIcon,
  CloseIcon,
  ClockIcon,
  PhoneIcon,
  RefreshIcon,
  TargetIcon,
  UsersIcon,
} from '../../../shared/icons/Icons';
import { PickerOption, PickerSheet } from '../../../shared/ui/PickerSheet';
import StatCardsRow, { StatCardItem } from '../../../shared/ui/StatCardsRow';
import { cardShadow } from '../../../shared/ui/tint';
import { ChevronDownIcon, SearchIcon } from '../../leads/view/components/leadIcons';
import {
  FOLLOW_UP_DATE_LABELS,
  FOLLOW_UP_STATE_LABELS,
  FOLLOW_UP_TYPE_LABELS,
  FollowUp,
  FollowUpDateFilter,
  FollowUpState,
  FollowUpType,
} from '../model/followUps.types';
import { useFollowUpsViewModel } from '../viewmodel/useFollowUpsViewModel';
import FollowUpCard from './components/FollowUpCard';

type FilterKey = 'state' | 'type' | 'source' | 'branch' | 'telecaller' | 'date';

const PILL_ICONS = {
  state: CheckIcon,
  type: PhoneIcon,
  source: TargetIcon,
  branch: BuildingIcon,
  telecaller: UsersIcon,
  date: CalendarIcon,
} as const;

/**
 * Follow-Ups: five count cards, floating search, six filter chips and one card per follow-up.
 * View opens the follow-up details screen. Edit opens the lead form (Add Lead screen).
 * Data comes from FollowUpsService (real API: server paging, search and filters).
 */
const FollowUpsScreen = ({ navigation, route }: ScreenProps<'FollowUps'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const vm = useFollowUpsViewModel(route.params?.date);
  const [picker, setPicker] = useState<FilterKey | null>(null);

  const onView = useCallback(
    (item: FollowUp) => navigation.navigate('FollowUpDetail', { followUpId: item.id }),
    [navigation],
  );
  const onEdit = useCallback(
    (item: FollowUp) => navigation.navigate('AddLead', { leadId: item.leadId }),
    [navigation],
  );

  const st = vm.stats;
  const num = (n?: number) => (n === undefined ? '-' : `${n}`);
  const cards: StatCardItem[] = [
    { key: 'leads', label: 'TOTAL LEADS', value: num(st?.totalLeads), hint: 'In your follow-up queue', tint: 'primary', Icon: UsersIcon },
    { key: 'total', label: 'TOTAL FOLLOW-UPS', value: num(st?.total), hint: 'Across all telecallers', tint: 'blue', Icon: RefreshIcon },
    { key: 'due', label: 'DUE TODAY', value: num(st?.dueToday), hint: 'Needs attention', tint: 'orange', Icon: AlertIcon },
    { key: 'done', label: 'COMPLETED', value: num(st?.completed), hint: 'Converted to customers', tint: 'green', Icon: CheckIcon },
    { key: 'appt', label: 'APPOINTMENT', value: num(st?.appointments), hint: 'Appointments booked', tint: 'purple', Icon: ClockIcon },
  ];

  const sheet = useMemo(() => {
    const names = (all: string, list: readonly string[]): PickerOption[] => [
      { value: '', label: all },
      ...list.map(v => ({ value: v, label: v })),
    ];
    const f = vm.filters;
    switch (picker) {
      case 'state':
        return {
          title: 'Status',
          options: [
            { value: '', label: 'All Status' },
            ...(Object.keys(FOLLOW_UP_STATE_LABELS) as FollowUpState[]).map(k => ({
              value: k,
              label: FOLLOW_UP_STATE_LABELS[k],
            })),
          ],
          selected: f.state,
        };
      case 'type':
        return {
          title: 'Follow-up Type',
          options: [
            { value: '', label: 'All Follow-up Type' },
            ...(Object.keys(FOLLOW_UP_TYPE_LABELS) as FollowUpType[]).map(k => ({
              value: k,
              label: FOLLOW_UP_TYPE_LABELS[k],
            })),
          ],
          selected: f.type,
        };
      case 'source':
        return { title: 'Source', options: names('All Source', vm.options.sources), selected: f.source };
      case 'branch':
        return { title: 'Branch', options: names('All Branch', vm.options.branches), selected: f.branch };
      case 'telecaller':
        return {
          title: 'Telecaller',
          options: names('All Telecaller', vm.options.telecallers),
          selected: f.telecaller,
        };
      case 'date':
        return {
          title: 'Dates',
          options: (Object.keys(FOLLOW_UP_DATE_LABELS) as FollowUpDateFilter[]).map(k => ({
            value: k,
            label: FOLLOW_UP_DATE_LABELS[k],
          })),
          selected: f.date,
        };
      default:
        return null;
    }
  }, [picker, vm.filters, vm.options]);

  const f = vm.filters;
  const allPills: { key: FilterKey; label: string; active: boolean }[] = [
    { key: 'state', label: f.state ? FOLLOW_UP_STATE_LABELS[f.state] : 'All Status', active: !!f.state },
    { key: 'type', label: f.type ? FOLLOW_UP_TYPE_LABELS[f.type] : 'All Types', active: !!f.type },
    { key: 'source', label: f.source || 'All Source', active: !!f.source },
    { key: 'branch', label: f.branch || 'All Branch', active: !!f.branch },
    { key: 'telecaller', label: f.telecaller || 'All Telecaller', active: !!f.telecaller },
    { key: 'date', label: FOLLOW_UP_DATE_LABELS[f.date], active: f.date !== 'all' },
  ];

  // Source / branch / telecaller chips only show when the server sent their options
  const hidden: Partial<Record<FilterKey, boolean>> = {
    source: !vm.options.sources.length,
    branch: !vm.options.branches.length,
    telecaller: !vm.options.telecallers.length,
  };
  const pills = allPills.filter(p => !hidden[p.key]);

  const header = (
    <View style={styles.header}>
      <StatCardsRow cards={cards} />

      <View style={[styles.search, cardShadow(colors, isDark, true)]}>
        <View style={styles.searchBadge}>
          <SearchIcon color={colors.primary} size={17} />
        </View>
        <TextInput
          value={f.query}
          onChangeText={t => vm.setFilter('query', t)}
          placeholder="Search by name, phone or lead ID"
          placeholderTextColor={colors.placeholder}
          style={styles.searchInput}
          returnKeyType="search"
          autoCorrect={false}
        />
        {f.query ? (
          <Pressable
            onPress={() => vm.setFilter('query', '')}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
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
              style={({ pressed }) => [
                styles.pill,
                p.active ? styles.pillActive : cardShadow(colors, isDark, false),
                pressed && styles.pressed,
              ]}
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
          {vm.total} {vm.total === 1 ? 'follow-up' : 'follow-ups'}
        </Text>
        {vm.hasFilters ? (
          <Pressable onPress={vm.clearFilters} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.clear}>Clear filters</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  const renderItem = useCallback(
    ({ item }: { item: FollowUp }) => <FollowUpCard item={item} onView={onView} onEdit={onEdit} />,
    [onView, onEdit],
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={vm.items}
        keyExtractor={i => i.id}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={
          vm.loading ? (
            <ActivityIndicator style={styles.loader} color={colors.primary} />
          ) : (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>
                {vm.error ? 'Could not load follow-ups' : 'No follow-ups found'}
              </Text>
              <Text style={styles.emptyText}>{vm.error ?? 'Try another search or filter.'}</Text>
              {vm.error ? (
                <Pressable onPress={vm.reload} accessibilityRole="button" style={styles.retry}>
                  <Text style={styles.retryText}>Retry</Text>
                </Pressable>
              ) : null}
            </View>
          )
        }
        ItemSeparatorComponent={Gap}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 32 }]}
        refreshControl={<RefreshControl refreshing={vm.refreshing} onRefresh={vm.refresh} />}
        onEndReached={vm.loadMore}
        onEndReachedThreshold={0.4}
        ListFooterComponent={vm.loadingMore ? <ActivityIndicator style={styles.loader} color={colors.primary} /> : undefined}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />

      {sheet && picker ? (
        <PickerSheet
          visible
          title={sheet.title}
          options={sheet.options}
          selected={sheet.selected}
          onSelect={value => vm.setFilter(picker, value as never)}
          onClose={() => setPicker(null)}
        />
      ) : null}
    </View>
  );
};

const gapStyle = { height: 12 };
const Gap = () => <View style={gapStyle} />;

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    list: { paddingBottom: 32 },
    header: { gap: 14, paddingTop: 12, paddingBottom: 12 },
    pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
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
    searchBadge: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    searchInput: { flex: 1, fontSize: 14.5, color: c.text, paddingVertical: 0 },
    pills: { gap: 10, paddingHorizontal: 16, paddingVertical: 6 },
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
    pillText: { flexShrink: 1, fontSize: 13, fontWeight: '700', color: c.text },
    pillTextActive: { color: c.buttonText },
    countRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20 },
    count: { fontSize: 12, color: c.textSecondary },
    clear: { fontSize: 12, fontWeight: '700', color: c.primary },
    loader: { paddingVertical: 48 },
    empty: { alignItems: 'center', gap: 6, paddingVertical: 48, paddingHorizontal: 32 },
    emptyTitle: { fontSize: 16, fontWeight: '800', color: c.text },
    emptyText: { fontSize: 13, color: c.textSecondary, textAlign: 'center' },
    retry: { marginTop: 8, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, backgroundColor: c.primarySoft },
    retryText: { fontSize: 14, fontWeight: '700', color: c.primarySoftText },
  });

export default memo(FollowUpsScreen);
