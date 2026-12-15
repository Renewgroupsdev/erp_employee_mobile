import React, { ComponentType, ReactElement, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StatItem } from '../../../../core/api';
import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../../navigation/dynamic/iconRegistry';
import { CloseIcon, GridIcon, IconProps } from '../../../../shared/icons/Icons';
import { PickerSheet } from '../../../../shared/ui/PickerSheet';
import { cardShadow, getTint, Tint } from '../../../../shared/ui/tint';
import { ChevronDownIcon, SearchIcon } from '../../../leads/view/components/leadIcons';
import { ResourceApi, ResourceRow, useResourceList } from '../../viewmodel/useResourceList';

const TONES: Record<string, Tint> = { blue: 'blue', green: 'green', purple: 'purple', red: 'pink', orange: 'orange' };

interface Props<T extends ResourceRow> {
  api: ResourceApi<T>;
  /** Singular word used in texts: "product", "vendor" */
  noun: string;
  searchPlaceholder: string;
  renderCard: (item: T, index: number, onDelete: (item: T) => void) => ReactElement;
  /** Tells the screen header whether to show its Add button (server `capabilities.create`) */
  onCreateAllowed?: (allowed: boolean) => void;
}

/**
 * Reusable list screen body: small stat tiles, search, filter pills, records, pull to refresh, paging.
 * Stats, filters (any key the server sends), the Add permission and every record come from the server answer,
 * so Products, Vendors and later Purchases all use this one component with their own card.
 */
const ResourceList = <T extends ResourceRow>({ api, noun, searchPlaceholder, renderCard, onCreateAllowed }: Props<T>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const vm = useResourceList<T>(api, noun);
  const [picker, setPicker] = useState<string | null>(null);

  const canCreate = vm.capabilities.create !== false;
  useEffect(() => onCreateAllowed?.(canCreate), [canCreate, onCreateAllowed]);

  const def = vm.filterDefs.find(f => f.key === picker);
  const sheetOptions = def ? [{ value: '', label: def.label }, ...(def.options ?? []).map(o => ({ value: o.value, label: o.count !== undefined ? `${o.label} (${o.count})` : o.label }))] : [];

  const header = (
    <View style={styles.header}>
      {vm.stats.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tiles}>
          {vm.stats.map((s: StatItem) => {
            const tint = getTint(colors, TONES[s.tone ?? ''] ?? 'primary');
            const Icon = (ICON_REGISTRY[s.icon ?? ''] ?? GridIcon) as ComponentType<IconProps>;
            return (
              <View key={s.key} style={[styles.tile, { backgroundColor: tint.tile }]}>
                <View style={[styles.tileIcon, { backgroundColor: tint.fg }]}>
                  <Icon color={colors.surface} size={15} />
                </View>
                <View>
                  <Text style={[styles.tileValue, { color: tint.fg }]}>{s.value}</Text>
                  <Text style={styles.tileLabel} numberOfLines={1}>{s.label}</Text>
                </View>
              </View>
            );
          })}
        </ScrollView>
      ) : null}

      <View style={[styles.search, cardShadow(colors, isDark, true)]}>
        <View style={styles.searchBadge}><SearchIcon color={colors.primary} size={17} /></View>
        <TextInput value={vm.query} onChangeText={vm.setQuery} placeholder={searchPlaceholder} placeholderTextColor={colors.placeholder} style={styles.searchInput} returnKeyType="search" autoCorrect={false} />
        {vm.query ? (
          <Pressable onPress={() => vm.setQuery('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
            <CloseIcon color={colors.textSecondary} size={18} />
          </Pressable>
        ) : null}
      </View>

      {vm.filterDefs.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
          {vm.filterDefs.map(f => {
            const chosen = vm.filters[f.key] ?? '';
            const on = !!chosen;
            const label = on ? f.options?.find(o => o.value === chosen)?.label ?? f.label : f.label;
            return (
              <Pressable
                key={f.key}
                onPress={() => setPicker(f.key)}
                accessibilityRole="button"
                accessibilityLabel={`Filter: ${label}`}
                style={({ pressed }) => [styles.pill, on ? styles.pillOn : cardShadow(colors, isDark, false), pressed && styles.pressed]}
              >
                <Text style={[styles.pillText, on && styles.pillTextOn]} numberOfLines={1}>{label}</Text>
                <ChevronDownIcon color={on ? colors.buttonText : colors.textSecondary} size={14} />
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <View style={styles.countRow}>
        <Text style={styles.count}>{vm.total} {vm.total === 1 ? noun : `${noun}s`}</Text>
        {vm.hasFilters ? (
          <Pressable onPress={vm.clearFilters} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.clear}>Clear filters</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  return (
    <View style={styles.flex}>
      <FlatList
        data={vm.items}
        keyExtractor={p => p.id}
        renderItem={({ item, index }) => renderCard(item, index, vm.confirmDelete)}
        ListHeaderComponent={header}
        ListEmptyComponent={
          vm.loading ? (
            <ActivityIndicator style={styles.loader} color={colors.primary} />
          ) : (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>{vm.error ? `Could not load ${noun}s` : `No ${noun}s found`}</Text>
              <Text style={styles.emptyText}>{vm.error ?? `Try another search or filter, or add a new ${noun}.`}</Text>
              {vm.error ? (
                <Pressable onPress={vm.retry} accessibilityRole="button" style={styles.retry}>
                  <Text style={styles.retryText}>Retry</Text>
                </Pressable>
              ) : null}
            </View>
          )
        }
        ListFooterComponent={vm.loadingMore ? <ActivityIndicator style={styles.loader} color={colors.primary} /> : undefined}
        ItemSeparatorComponent={Gap}
        onEndReached={vm.loadMore}
        onEndReachedThreshold={0.4}
        refreshControl={<RefreshControl refreshing={vm.refreshing} onRefresh={vm.reload} />}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />

      {def ? (
        <PickerSheet visible title={def.label.replace(/^All /, '')} options={sheetOptions} selected={vm.filters[def.key] ?? ''} onSelect={v => vm.setFilter(def.key, v)} onClose={() => setPicker(null)} />
      ) : null}
    </View>
  );
};

const gapStyle = { height: 12 };
const Gap = () => <View style={gapStyle} />;

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    flex: { flex: 1 },
    pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
    header: { gap: 14, paddingTop: 12, paddingBottom: 12 },
    tiles: { gap: 10, paddingHorizontal: 16 },
    tile: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 56, paddingHorizontal: 12, borderRadius: 16 },
    tileIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    tileValue: { fontSize: 18, fontWeight: '800', lineHeight: 21 },
    tileLabel: { fontSize: 10.5, fontWeight: '700', color: c.textSecondary },
    search: {
      flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, marginHorizontal: 16, paddingLeft: 8, paddingRight: 16, borderRadius: 26,
      backgroundColor: c.surface, borderWidth: isDark ? StyleSheet.hairlineWidth : 0, borderColor: c.border,
    },
    searchBadge: { width: 36, height: 36, borderRadius: 18, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    searchInput: { flex: 1, fontSize: 14.5, color: c.text, paddingVertical: 0 },
    pills: { gap: 10, paddingHorizontal: 16, paddingVertical: 6 },
    pill: {
      flexDirection: 'row', alignItems: 'center', gap: 7, height: 40, maxWidth: 220, paddingHorizontal: 14, borderRadius: 20,
      backgroundColor: c.surface, borderWidth: isDark ? StyleSheet.hairlineWidth : 0, borderColor: c.border,
    },
    pillOn: { backgroundColor: c.primary },
    pillText: { flexShrink: 1, fontSize: 13, fontWeight: '700', color: c.text },
    pillTextOn: { color: c.buttonText },
    countRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 },
    count: { fontSize: 12, color: c.textSecondary },
    clear: { fontSize: 12, fontWeight: '700', color: c.primary },
    loader: { paddingVertical: 48 },
    empty: { alignItems: 'center', gap: 6, paddingVertical: 48, paddingHorizontal: 32 },
    emptyTitle: { fontSize: 16, fontWeight: '800', color: c.text },
    emptyText: { fontSize: 13, color: c.textSecondary, textAlign: 'center' },
    retry: { marginTop: 8, paddingHorizontal: 22, paddingVertical: 10, borderRadius: 20, backgroundColor: c.primary },
    retryText: { fontSize: 13, fontWeight: '800', color: c.buttonText },
  });

export default ResourceList;
