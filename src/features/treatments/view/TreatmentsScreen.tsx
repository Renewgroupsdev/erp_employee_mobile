import React, { ComponentType, memo, useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StatItem } from '../../../core/api';
import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { ScreenProps } from '../../../navigation/types';
import { CloseIcon, GridIcon, IconProps } from '../../../shared/icons/Icons';
import { PickerSheet } from '../../../shared/ui/PickerSheet';
import StatCardsRow, { StatCardItem } from '../../../shared/ui/StatCardsRow';
import { cardShadow, Tint } from '../../../shared/ui/tint';
import { ChevronDownIcon, PlusIcon, SearchIcon } from '../../leads/view/components/leadIcons';
import { Treatment, TreatmentStatus } from '../model/treatments.types';
import { useTreatmentsViewModel } from '../viewmodel/useTreatmentsViewModel';
import TreatmentCard from './components/TreatmentCard';

type FilterKey = 'category' | 'status';

const TONES: Record<string, Tint> = { blue: 'blue', green: 'green', purple: 'purple', red: 'pink', orange: 'orange' };
const HINTS: Record<string, string> = { total: 'All treatments', active: 'Bookable now', inactive: 'Hidden from booking' };

/**
 * Treatment Management: stat cards, search, Category / Status filters and one card per treatment
 * with View, Edit and Delete. Everything comes from GET treatments (docs/TREATMENTS_API.md).
 */
const TreatmentsScreen = ({ navigation }: ScreenProps<'Treatments'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const vm = useTreatmentsViewModel();
  const insets = useSafeAreaInsets();
  const [picker, setPicker] = useState<FilterKey | null>(null);

  const canCreate = vm.capabilities.create !== false;
  const openCreate = useCallback(() => navigation.navigate('TreatmentForm'), [navigation]);
  const openView = useCallback((t: Treatment) => navigation.navigate('TreatmentForm', { treatmentId: t.id, readOnly: true }), [navigation]);
  const openEdit = useCallback((t: Treatment) => navigation.navigate('TreatmentForm', { treatmentId: t.id }), [navigation]);

  // "Create" lives in the navigation header (top right)
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: canCreate
        ? () => (
            <Pressable
              onPress={openCreate}
              accessibilityRole="button"
              accessibilityLabel="Create treatment"
              style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
            >
              <PlusIcon color={colors.primary} size={15} strokeWidth={2.8} />
              <Text style={styles.addText}>Create</Text>
            </Pressable>
          )
        : undefined,
    });
  }, [navigation, openCreate, canCreate, styles, colors.primary]);

  const cards: StatCardItem[] = useMemo(
    () =>
      vm.stats.map((s: StatItem) => ({
        key: s.key,
        label: s.label.toUpperCase(),
        value: String(s.value),
        hint: HINTS[s.key] ?? 'Treatments',
        tint: TONES[s.tone ?? ''] ?? 'primary',
        Icon: (ICON_REGISTRY[s.icon ?? ''] ?? GridIcon) as ComponentType<IconProps>,
      })),
    [vm.stats],
  );

  const sheet = useMemo(() => {
    if (picker === 'category') {
      return {
        title: 'Category',
        options: [{ value: '', label: 'All Category' }, ...vm.categories],
        selected: vm.filters.category,
      };
    }
    if (picker === 'status') {
      return {
        title: 'Status',
        options: [
          { value: '', label: 'All Status' },
          ...vm.statuses
            .filter(o => o.value && o.value !== 'all')
            .map(o => ({ value: o.value, label: o.count !== undefined ? `${o.label} (${o.count})` : o.label })),
        ],
        selected: vm.filters.status,
      };
    }
    return null;
  }, [picker, vm.categories, vm.statuses, vm.filters.category, vm.filters.status]);

  const statusLabel = vm.statuses.find(o => o.value === vm.filters.status)?.label;
  const pills: { key: FilterKey; label: string; active: boolean }[] = [
    { key: 'category', label: vm.categories.find(c => c.value === vm.filters.category)?.label || 'All Category', active: !!vm.filters.category },
    { key: 'status', label: statusLabel || 'All Status', active: !!vm.filters.status },
  ];

  const header = (
    <View style={styles.header}>
      {cards.length ? <StatCardsRow cards={cards} /> : null}

      <View style={[styles.search, cardShadow(colors, isDark, true)]}>
        <View style={styles.searchBadge}>
          <SearchIcon color={colors.primary} size={17} />
        </View>
        <TextInput
          value={vm.filters.query}
          onChangeText={t => vm.setFilter('query', t)}
          placeholder="Search treatment by name or description"
          placeholderTextColor={colors.placeholder}
          style={styles.searchInput}
          returnKeyType="search"
          autoCorrect={false}
        />
        {vm.filters.query ? (
          <Pressable onPress={() => vm.setFilter('query', '')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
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
            <Text style={[styles.pillText, p.active && styles.pillTextActive]} numberOfLines={1}>{p.label}</Text>
            <ChevronDownIcon color={p.active ? colors.buttonText : colors.textSecondary} size={14} />
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.countRow}>
        <Text style={styles.count}>
          {vm.total} {vm.total === 1 ? 'treatment' : 'treatments'}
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
    ({ item }: { item: Treatment }) => <TreatmentCard item={item} onView={openView} onEdit={openEdit} onDelete={vm.confirmDelete} />,
    [openView, openEdit, vm.confirmDelete],
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={vm.items}
        keyExtractor={t => t.id}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={
          vm.loading ? (
            <ActivityIndicator style={styles.loader} color={colors.primary} />
          ) : (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>{vm.error ? 'Could not load treatments' : 'No treatments found'}</Text>
              <Text style={styles.emptyText}>{vm.error ?? 'Try another search or filter, or create a new treatment.'}</Text>
              {vm.error ? (
                <Pressable onPress={vm.retry} accessibilityRole="button" style={styles.retryBtn}>
                  <Text style={styles.retryText}>Retry</Text>
                </Pressable>
              ) : null}
            </View>
          )
        }
        ItemSeparatorComponent={Gap}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        ListFooterComponent={vm.loadingMore ? <ActivityIndicator style={styles.loader} color={colors.primary} /> : undefined}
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
          onSelect={value => {
            if (picker === 'status') {
              vm.setFilter('status', value as TreatmentStatus | '');
            } else {
              vm.setFilter('category', value);
            }
          }}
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
    header: { gap: 14, paddingTop: 12, paddingBottom: 12 },
    addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 14, borderRadius: 17, backgroundColor: c.surface },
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
    loader: { paddingVertical: 48 },
    empty: { alignItems: 'center', gap: 6, paddingVertical: 48, paddingHorizontal: 32 },
    emptyTitle: { fontSize: 16, fontWeight: '800', color: c.text },
    emptyText: { fontSize: 13, color: c.textSecondary, textAlign: 'center' },
    retryBtn: { marginTop: 8, paddingHorizontal: 22, paddingVertical: 10, borderRadius: 20, backgroundColor: c.primary },
    retryText: { fontSize: 13, fontWeight: '800', color: c.buttonText },
  });

export default memo(TreatmentsScreen);
