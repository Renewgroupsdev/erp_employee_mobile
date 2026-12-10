import React, { memo, useCallback, useLayoutEffect, useMemo, useState } from 'react';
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
import { cardShadow } from '../../../shared/ui/tint';
import { Lead, LEAD_DATE_LABELS, LeadDateFilter, LeadStatus } from '../model/leads.types';
import { useLeadsViewModel } from '../viewmodel/useLeadsViewModel';
import LeadCard from './components/LeadCard';
import LeadStatCards from './components/LeadStatCards';
import { BuildingIcon, CalendarIcon, CloseIcon, PhoneIcon, TargetIcon } from '../../../shared/icons/Icons';
import { ChevronDownIcon, PlusIcon, SearchIcon } from './components/leadIcons';
import { PickerOption, PickerSheet } from '../../../shared/ui/PickerSheet';

type FilterKey = 'source' | 'branch' | 'telecaller' | 'date';

const PILL_ICONS = {
  source: TargetIcon,
  branch: BuildingIcon,
  telecaller: PhoneIcon,
  date: CalendarIcon,
} as const;

/**
 * Lead Management: action buttons, five count cards, search, four filters (Source, Branch,
 * Telecaller, Dates), and one card per lead. "Add Lead" is in the header. iOS and Android look the same.
 * Data comes from LeadsService (real API: server paging, search and filters).
 */
const LeadsScreen = ({ navigation }: ScreenProps<'Leads'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const vm = useLeadsViewModel();
  const insets = useSafeAreaInsets();
  const [picker, setPicker] = useState<FilterKey | null>(null);

  const openAdd = useCallback(() => navigation.navigate('AddLead'), [navigation]);
  const openEdit = useCallback(
    (lead: Lead) => navigation.navigate('AddLead', { leadId: lead.id }),
    [navigation],
  );

  // "Add Lead" lives in the navigation header (top right)
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          onPress={openAdd}
          accessibilityRole="button"
          accessibilityLabel="Add lead"
          style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
        >
          <PlusIcon color={colors.primary} size={15} strokeWidth={2.8} />
          <Text style={styles.addText}>Add Lead</Text>
        </Pressable>
      ),
    });
  }, [navigation, openAdd, styles, colors.primary]);

  const sheet = useMemo(() => {
    const opt = (all: string, list: readonly string[]): PickerOption[] => [
      { value: '', label: all },
      ...list.map(v => ({ value: v, label: v })),
    ];
    const f = vm.filters;
    switch (picker) {
      case 'source':
        return { title: 'Source', options: opt('All Source', vm.options.sources), selected: f.source };
      case 'branch':
        return { title: 'Branch', options: opt('All Branch', vm.options.branches), selected: f.branch };
      case 'telecaller':
        return {
          title: 'Telecaller',
          options: opt('All Telecaller', vm.options.telecallers),
          selected: f.telecaller,
        };
      case 'date':
        return {
          title: 'Dates',
          options: (Object.keys(LEAD_DATE_LABELS) as LeadDateFilter[]).map(k => ({
            value: k,
            label: LEAD_DATE_LABELS[k],
          })),
          selected: f.date,
        };
      default:
        return null;
    }
  }, [picker, vm.filters, vm.options]);

  const pills: { key: FilterKey; label: string; active: boolean }[] = [
    { key: 'source', label: vm.filters.source || 'All Source', active: !!vm.filters.source },
    { key: 'branch', label: vm.filters.branch || 'All Branch', active: !!vm.filters.branch },
    {
      key: 'telecaller',
      label: vm.filters.telecaller || 'All Telecaller',
      active: !!vm.filters.telecaller,
    },
    { key: 'date', label: LEAD_DATE_LABELS[vm.filters.date], active: vm.filters.date !== 'all' },
  ];

  const header = (
    <View style={styles.header}>
      <LeadStatCards stats={vm.stats} />

      {/* Floating search pill */}
      <View style={[styles.search, cardShadow(colors, isDark, true)]}>
        <View style={styles.searchBadge}>
          <SearchIcon color={colors.primary} size={17} />
        </View>
        <TextInput
          value={vm.filters.query}
          onChangeText={t => vm.setFilter('query', t)}
          placeholder="Search by name, phone or lead ID"
          placeholderTextColor={colors.placeholder}
          style={styles.searchInput}
          returnKeyType="search"
          autoCorrect={false}
        />
        {vm.filters.query ? (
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

      {/* Status tabs with the server's counts */}
      {vm.statusOptions.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
          {vm.statusOptions.map(o => {
            const value = o.value === 'all' ? '' : o.value;
            const active = vm.filters.status === value;
            return (
              <Pressable
                key={o.value}
                onPress={() => vm.setFilter('status', value as LeadStatus | '')}
                accessibilityRole="button"
                accessibilityLabel={`Status: ${o.label}`}
                style={({ pressed }) => [styles.tab, active && styles.tabActive, pressed && styles.pressed]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{o.label}</Text>
                {o.count !== undefined ? (
                  <View style={[styles.tabCount, active && styles.tabCountActive]}>
                    <Text style={[styles.tabCountText, active && styles.tabTextActive]}>{o.count}</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {/* Filter chips: icon + value, filled blue when a filter is on */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
        {pills.map(p => {
          const Icon = PILL_ICONS[p.key];
          const fg = p.active ? colors.buttonText : colors.primary;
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
              <Icon color={fg} size={15} />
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
          {vm.total} {vm.total === 1 ? 'record' : 'records'}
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
    ({ item }: { item: Lead }) => (
      <LeadCard lead={item} onEdit={openEdit} onDelete={vm.confirmDelete} />
    ),
    [openEdit, vm.confirmDelete],
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={vm.leads}
        keyExtractor={l => l.id}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={
          vm.loading ? (
            <ActivityIndicator style={styles.loader} color={colors.primary} />
          ) : (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>{vm.error ? 'Could not load leads' : 'No leads found'}</Text>
              <Text style={styles.emptyText}>
                {vm.error ?? 'Try another search or filter, or add a new lead.'}
              </Text>
              {vm.error ? (
                <Pressable onPress={vm.retry} accessibilityRole="button" style={styles.retryBtn}>
                  <Text style={styles.retryText}>Retry</Text>
                </Pressable>
              ) : null}
            </View>
          )
        }
        ItemSeparatorComponent={Gap}
        // Bottom space = phone's bottom bar / gesture area + room, so the last card is never cut off
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 32 }]}
        ListFooterComponent={
          vm.loadingMore ? <ActivityIndicator style={styles.loader} color={colors.primary} /> : undefined
        }
        onEndReached={vm.loadMore}
        onEndReachedThreshold={0.4}
        refreshControl={<RefreshControl refreshing={vm.refreshing} onRefresh={vm.reload} />}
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
    addBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      height: 34,
      paddingHorizontal: 14,
      borderRadius: 17,
      backgroundColor: c.surface,
    },
    addText: { fontSize: 13, fontWeight: '800', color: c.primary },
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
    tab: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      height: 36,
      paddingLeft: 14,
      paddingRight: 8,
      borderRadius: 18,
      backgroundColor: c.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
    },
    tabActive: { backgroundColor: c.primarySoft, borderColor: c.primary },
    tabText: { fontSize: 13, fontWeight: '700', color: c.textSecondary },
    tabTextActive: { color: c.primarySoftText },
    tabCount: {
      minWidth: 22,
      height: 22,
      paddingHorizontal: 6,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.mutedChip,
    },
    tabCountActive: { backgroundColor: c.surface },
    tabCountText: { fontSize: 11.5, fontWeight: '800', color: c.textSecondary },
    pillText: { flexShrink: 1, fontSize: 13, fontWeight: '700', color: c.text },
    pillTextActive: { color: c.buttonText },
    countRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20 },
    count: { fontSize: 12, color: c.textSecondary },
    clear: { fontSize: 12, fontWeight: '700', color: c.primary },
    loader: { paddingVertical: 48 },
    empty: { alignItems: 'center', gap: 6, paddingVertical: 48, paddingHorizontal: 32 },
    emptyTitle: { fontSize: 16, fontWeight: '800', color: c.text },
    retryBtn: { marginTop: 8, paddingHorizontal: 22, paddingVertical: 10, borderRadius: 20, backgroundColor: c.primary },
    retryText: { fontSize: 13, fontWeight: '800', color: c.buttonText },
    emptyText: { fontSize: 13, color: c.textSecondary, textAlign: 'center' },
  });

export default memo(LeadsScreen);
