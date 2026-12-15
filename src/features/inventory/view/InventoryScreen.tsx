import React, { ComponentType, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StatItem } from '../../../core/api';
import { useAccess } from '../../../core/access/accessStore';
import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { ScreenProps } from '../../../navigation/types';
import { CloseIcon, GridIcon, IconProps } from '../../../shared/icons/Icons';
import StatCardsRow, { StatCardItem } from '../../../shared/ui/StatCardsRow';
import { cardShadow, getTint, Tint } from '../../../shared/ui/tint';
import { PlusIcon, SearchIcon } from '../../leads/view/components/leadIcons';
import { serverModules } from '../../modules/model/modules';
import { DEFAULT_ENDPOINT, InventoryKind, InventoryRow, InventoryTab, KIND_TEXT, kindOf } from '../model/inventory';
import ProductsList from './ProductsList';
import VendorsList from './VendorsList';
import { InventoryService } from '../service/inventoryService';

const TONES: Record<string, Tint> = { blue: 'blue', green: 'green', purple: 'purple', red: 'pink', orange: 'orange' };
const AVATARS: Tint[] = ['blue', 'green', 'orange', 'purple', 'pink', 'primary'];

/* ---------- one record ---------- */
const InventoryCard = memo(({ row, index }: { row: InventoryRow; index: number }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const av = getTint(colors, AVATARS[index % AVATARS.length]);
  const badge = row.badge ? getTint(colors, row.badge.tint) : null;
  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={styles.cardTop}>
        <View style={[styles.avatar, { backgroundColor: av.bg }]}>
          <Text style={[styles.avatarText, { color: av.fg }]}>{row.title.trim().charAt(0).toUpperCase() || '?'}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={styles.title} numberOfLines={1}>{row.title}</Text>
          {row.subtitle ? <Text style={styles.sub} numberOfLines={1}>{row.subtitle}</Text> : null}
        </View>
        {badge && row.badge ? (
          <View style={[styles.pill, { backgroundColor: badge.bg }]}>
            <View style={[styles.dot, { backgroundColor: badge.fg }]} />
            <Text style={[styles.pillText, { color: badge.fg }]}>{row.badge.label}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.facts}>
        {row.facts.map(f => (
          <View key={f.label} style={styles.flex}>
            <Text style={styles.factLabel}>{f.label}</Text>
            <Text style={styles.factValue} numberOfLines={1}>{f.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
});

/* ---------- list of one tab: stats + search + records, all from its API ---------- */
const InventoryList = memo(({ tab }: { tab: InventoryTab }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const text = KIND_TEXT[tab.kind];

  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [stats, setStats] = useState<StatItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [applied, setApplied] = useState('');
  const page = useRef(1);
  const hasMore = useRef(false);
  const busy = useRef(false);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setApplied(query), 400);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      abort.current?.abort();
      const c = new AbortController();
      abort.current = c;
      busy.current = false;
      setError(null);
      if (mode === 'refresh') {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        const r = await InventoryService.list(tab.kind, tab.endpoint, { page: 1, search: applied }, c.signal);
        if (c.signal.aborted) {
          return;
        }
        page.current = 1;
        hasMore.current = r.pagination.hasMore === true;
        setRows(r.items);
        setStats(r.stats);
        setTotal(r.pagination.total ?? r.items.length);
      } catch (e) {
        if (!c.signal.aborted) {
          setError(e instanceof Error ? e.message : 'Could not load.');
        }
      } finally {
        if (!c.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [tab.kind, tab.endpoint, applied],
  );

  useEffect(() => {
    load('initial');
    return () => abort.current?.abort();
  }, [load]);

  const loadMore = useCallback(async () => {
    if (busy.current || !hasMore.current || loading) {
      return;
    }
    busy.current = true;
    setMore(true);
    try {
      const next = page.current + 1;
      const r = await InventoryService.list(tab.kind, tab.endpoint, { page: next, search: applied });
      page.current = next;
      hasMore.current = r.pagination.hasMore === true;
      setRows(prev => [...prev, ...r.items.filter(n => !prev.some(p => p.id === n.id))]);
    } catch {
      /* pull to refresh retries */
    } finally {
      busy.current = false;
      setMore(false);
    }
  }, [tab.kind, tab.endpoint, applied, loading]);

  const cards: StatCardItem[] = useMemo(
    () =>
      stats.map(st => ({
        key: st.key,
        label: st.label.toUpperCase(),
        value: String(st.value),
        hint: tab.label,
        tint: TONES[st.tone ?? ''] ?? 'primary',
        Icon: (ICON_REGISTRY[st.icon ?? ''] ?? GridIcon) as ComponentType<IconProps>,
      })),
    [stats, tab.label],
  );

  const header = (
    <View style={styles.header}>
      {cards.length ? <StatCardsRow cards={cards} /> : null}
      <View style={[styles.search, cardShadow(colors, isDark, true)]}>
        <View style={styles.searchBadge}><SearchIcon color={colors.primary} size={17} /></View>
        <TextInput value={query} onChangeText={setQuery} placeholder={text.search} placeholderTextColor={colors.placeholder} style={styles.searchInput} autoCorrect={false} returnKeyType="search" />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
            <CloseIcon color={colors.textSecondary} size={18} />
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.count}>{total} {tab.label}</Text>
    </View>
  );

  return (
    <FlatList
      data={rows}
      keyExtractor={r => r.id}
      renderItem={({ item, index }) => <InventoryCard row={item} index={index} />}
      ListHeaderComponent={header}
      ListEmptyComponent={
        loading ? (
          <ActivityIndicator style={styles.loader} color={colors.primary} />
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>{error ? 'Could not load' : text.empty}</Text>
            {error ? <Text style={styles.emptyText}>{error}</Text> : null}
            {error ? (
              <Pressable onPress={() => load('initial')} accessibilityRole="button" style={styles.retry}>
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            ) : null}
          </View>
        )
      }
      ListFooterComponent={more ? <ActivityIndicator style={styles.loader} color={colors.primary} /> : undefined}
      ItemSeparatorComponent={Gap}
      onEndReached={loadMore}
      onEndReachedThreshold={0.4}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load('refresh')} />}
      contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
    />
  );
});

/**
 * Inventory: tabs come from the menu response (children of the Inventory item), each tab is a sample
 * list screen (Product / Vendor / Purchase) filled from its API endpoint. Restyle freely: the data layer is separate.
 */
const InventoryScreen = ({ route, navigation }: ScreenProps<'Inventory'>) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const access = useAccess();

  const tabs = useMemo<InventoryTab[]>(() => {
    const parent = serverModules(access)?.find(m => m.route === 'Inventory');
    const out: InventoryTab[] = [];
    (parent?.children ?? []).forEach(c => {
      const kind = kindOf(c.key, c.endpoint, c.label);
      if (kind) {
        out.push({ key: c.key, label: c.label, icon: c.icon, kind, endpoint: c.endpoint || DEFAULT_ENDPOINT[kind] });
      }
    });
    if (out.length) {
      return out;
    }
    // menu has no children for Inventory: show the three standard ones
    return (['products', 'vendors', 'purchases'] as InventoryKind[]).map(kind => ({
      key: kind,
      label: kind === 'products' ? 'Products' : kind === 'vendors' ? 'Vendors' : 'Purchases',
      icon: KIND_TEXT[kind].icon,
      kind,
      endpoint: DEFAULT_ENDPOINT[kind],
    }));
  }, [access]);

  const wanted = route.params?.tab;
  const wantedAt = route.params?.at;
  const [activeKey, setActiveKey] = useState(tabs.find(t => t.kind === wanted)?.key ?? tabs[0].key);
  useEffect(() => {
    const hit = tabs.find(t => t.kind === wanted);
    if (hit) {
      setActiveKey(hit.key);
    }
  }, [wanted, wantedAt, tabs]);
  const active = tabs.find(t => t.key === activeKey) ?? tabs[0];
  const [canCreate, setCanCreate] = useState(true);

  // Header: the menu item's name as title, and "+ Add Product" at the top right (Products only)
  useLayoutEffect(() => {
    navigation.setOptions({
      title: active.label,
      headerRight:
        (active.kind === 'products' || active.kind === 'vendors') && canCreate
          ? () => (
              <Pressable onPress={() => navigation.navigate(active.kind === 'vendors' ? 'VendorForm' : 'ProductForm')} accessibilityRole="button" accessibilityLabel={active.kind === 'vendors' ? 'Add vendor' : 'Add product'} hitSlop={8} style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}>
                <PlusIcon color={colors.primary} size={15} strokeWidth={2.8} />
                <Text style={styles.addText}>Add</Text>
              </Pressable>
            )
          : undefined,
    });
  }, [navigation, active.label, active.kind, canCreate, styles, colors.primary]);

  return (
    <View style={styles.screen}>
      {active.kind === 'products' ? (
        <ProductsList key={active.key} onCreateAllowed={setCanCreate} />
      ) : active.kind === 'vendors' ? (
        <VendorsList key={active.key} onCreateAllowed={setCanCreate} />
      ) : (
        <InventoryList key={active.key} tab={active} />
      )}
    </View>
  );
};

const gapStyle = { height: 12 };
const Gap = () => <View style={gapStyle} />;

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },
    addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 32, paddingHorizontal: 10, borderRadius: 16, backgroundColor: c.surface },
    addText: { fontSize: 13, fontWeight: '800', color: c.primary },
    pressed: { opacity: 0.85 },
    tabBar: { backgroundColor: c.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    tabs: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
    tab: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: c.primarySoft },
    tabOn: { backgroundColor: c.primary },
    tabNo: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface },
    tabNoOn: { backgroundColor: 'rgba(255,255,255,0.25)' },
    tabNoText: { fontSize: 11, fontWeight: '800', color: c.primary },
    tabNoTextOn: { color: c.onPrimary },
    tabText: { fontSize: 13.5, fontWeight: '800', color: c.textSecondary },
    tabTextOn: { color: c.onPrimary },
    header: { gap: 14, paddingTop: 12, paddingBottom: 12 },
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
    count: { paddingHorizontal: 20, fontSize: 12, color: c.textSecondary },
    card: { marginHorizontal: 16, padding: 14, gap: 12, borderRadius: 20, backgroundColor: c.surface },
    cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 18, fontWeight: '800' },
    title: { fontSize: 15.5, fontWeight: '800', color: c.text },
    sub: { fontSize: 11.5, color: c.textSecondary, marginTop: 2, fontWeight: '600' },
    pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 26, borderRadius: 13 },
    dot: { width: 6, height: 6, borderRadius: 3 },
    pillText: { fontSize: 11, fontWeight: '800' },
    facts: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 14, backgroundColor: c.subtleBackground },
    factLabel: { fontSize: 10, fontWeight: '700', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: 0.3 },
    factValue: { fontSize: 13, fontWeight: '800', color: c.text, marginTop: 2 },
    loader: { paddingVertical: 48 },
    empty: { alignItems: 'center', gap: 6, paddingVertical: 48, paddingHorizontal: 32 },
    emptyTitle: { fontSize: 16, fontWeight: '800', color: c.text },
    emptyText: { fontSize: 13, color: c.textSecondary, textAlign: 'center' },
    retry: { marginTop: 8, paddingHorizontal: 22, paddingVertical: 10, borderRadius: 20, backgroundColor: c.primary },
    retryText: { fontSize: 13, fontWeight: '800', color: c.buttonText },
  });

export default memo(InventoryScreen);
