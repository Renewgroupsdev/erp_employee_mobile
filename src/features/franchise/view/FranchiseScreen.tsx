import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ListQuery } from '../../../core/api';
import { useApi } from '../../../core/hooks/useApi';
import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { ScreenProps } from '../../../navigation/types';
import { AppAlert } from '../../../shared/alert';
import { BuildingIcon, CloseIcon, EyeIcon, GridIcon, LocationIcon } from '../../../shared/icons/Icons';
import { PickerOption, PickerSheet } from '../../../shared/ui/PickerSheet';
import { cardShadow, getTint, Tint } from '../../../shared/ui/tint';
import { ChevronDownIcon, SearchIcon, TrashIcon } from '../../leads/view/components/leadIcons';
import { formatRupees, Franchise, FranchiseStatus } from '../model/franchise';
import { FranchiseService } from '../service/franchiseService';

const STATUS_TINT: Record<FranchiseStatus, Tint> = { Active: 'green', Pending: 'orange', Inactive: 'pink' };
const AVATAR_TINTS: Tint[] = ['blue', 'green', 'orange', 'purple', 'pink', 'primary'];

const Tile = memo(({ label, value, tint, icon, wide }: { label: string; value: string; tint: Tint; icon: string; wide?: boolean }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const t = getTint(colors, tint);
  const Icon = ICON_REGISTRY[icon] ?? GridIcon;
  return (
    <View style={[styles.tile, wide && styles.tileWide, { backgroundColor: t.tile }]}>
      <View style={[styles.tileIcon, { backgroundColor: t.fg }]}><Icon color={colors.surface} size={16} /></View>
      <View style={styles.flex}>
        <Text style={[styles.tileValue, { color: t.fg }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
        <Text style={styles.tileLabel} numberOfLines={1}>{label}</Text>
      </View>
    </View>
  );
});

const FranchiseCard = memo(({ f, onView, onDelete }: { f: Franchise; onView: (f: Franchise) => void; onDelete: (f: Franchise) => void }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const av = getTint(colors, AVATAR_TINTS[Number(f.id) % AVATAR_TINTS.length]);
  const st = getTint(colors, STATUS_TINT[f.status]);
  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={styles.cardTop}>
        <View style={[styles.avatar, { backgroundColor: av.bg }]}><Text style={[styles.avatarText, { color: av.fg }]}>{f.name[0]}</Text></View>
        <View style={styles.flex}>
          <Text style={styles.name} numberOfLines={1}>{f.name}</Text>
          <Text style={styles.sub} numberOfLines={1}>{f.code} · {f.ownerCompany}</Text>
        </View>
        <View style={[styles.pill, { backgroundColor: st.bg }]}>
          <View style={[styles.dot, { backgroundColor: st.fg }]} />
          <Text style={[styles.pillText, { color: st.fg }]}>{f.status}</Text>
        </View>
      </View>

      <View style={styles.loc}>
        <LocationIcon color={colors.primary} size={14} />
        <Text style={styles.locText}>{f.city}, {f.state}</Text>
      </View>

      <View style={styles.box}>
        <View style={styles.flex}><Text style={styles.label}>Total sales</Text><Text style={styles.value}>{formatRupees(f.totalSales)}</Text></View>
        <View style={styles.flex}><Text style={styles.label}>Renew share</Text><Text style={styles.value}>{formatRupees(f.renewShare)}</Text></View>
        <View style={styles.flex}><Text style={styles.label}>Owner</Text><Text style={styles.value} numberOfLines={1}>{f.ownerName}</Text></View>
      </View>

      <View style={styles.actions}>
        <Pressable onPress={() => onDelete(f)} style={[styles.act, styles.actGhost]} accessibilityRole="button" accessibilityLabel={`Delete ${f.name}`}>
          <TrashIcon color={colors.error} size={16} />
          <Text style={styles.actGhostText}>Delete</Text>
        </Pressable>
        <Pressable onPress={() => onView(f)} style={[styles.act, styles.actPrimary]} accessibilityRole="button" accessibilityLabel={`View ${f.name}`}>
          <EyeIcon color={colors.onPrimary} size={16} />
          <Text style={styles.actPrimaryText}>View</Text>
        </Pressable>
      </View>
    </View>
  );
});

/**
 * Franchise Management: five stat tiles, search + status / city filters,
 * and one card per franchise with View and Delete.
 */
const FranchiseScreen = ({ navigation }: ScreenProps<'Franchise'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const listPad = [styles.list, { paddingBottom: insets.bottom + 32 }];
  const list = useApi((signal: AbortSignal, q?: ListQuery) => FranchiseService.list(q, signal));
  const { execute } = list;
  const items = useMemo(() => list.data?.items ?? [], [list.data]);
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(() => execute({ perPage: 100 }), [execute]);
  useEffect(() => {
    load();
  }, [load]);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [city, setCity] = useState('');
  const [picker, setPicker] = useState<'status' | 'city' | null>(null);

  const onView = useCallback((f: Franchise) => navigation.navigate('FranchiseDetail', { franchiseId: f.id }), [navigation]);
  const onDelete = useCallback((f: Franchise) => {
    AppAlert.confirm({
      title: 'Delete franchise?',
      message: `${f.name} (${f.code}) will be removed.`,
      confirmText: 'Delete',
      destructive: true,
      onConfirm: () => {
        FranchiseService.remove(f.id)
          .then(load)
          .catch(e => AppAlert.show('Could not delete', e instanceof Error ? e.message : 'Try again.'));
      },
    });
  }, [load]);

  const q = query.trim().toLowerCase();
  const rows = useMemo(
    () => items.filter(f => (!status || f.status === status) && (!city || f.city === city) && (!q || [f.name, f.ownerName, f.ownerCompany, f.code].some(v => v.toLowerCase().includes(q)))),
    [items, status, city, q],
  );
  const cities = useMemo(() => Array.from(new Set(items.map(f => f.city))).sort(), [items]);
  const count = (s: FranchiseStatus) => items.filter(f => f.status === s).length;
  const sales = items.reduce((s, f) => s + f.totalSales, 0);
  const share = items.reduce((s, f) => s + f.renewShare, 0);

  const sheet: PickerOption[] =
    picker === 'status'
      ? [{ value: '', label: 'All Status' }, ...(['Active', 'Pending', 'Inactive'] as const).map(v => ({ value: v, label: v }))]
      : [{ value: '', label: 'All City' }, ...cities.map(v => ({ value: v, label: v }))];

  const header = (
    <View style={styles.header}>
      <View style={styles.tiles}>
        <Tile label="Total franchises" value={String(items.length)} tint="blue" icon="building" />
        <Tile label="Active" value={String(count('Active'))} tint="green" icon="check" />
        <Tile label="Pending" value={String(count('Pending'))} tint="orange" icon="clock" />
        <Tile label="Total sales" value={formatRupees(sales)} tint="primary" icon="chart" />
        <Tile label={`Renew share (company) · ${sales ? Math.round((share / sales) * 100) : 0}% of total`} value={formatRupees(share)} tint="purple" icon="receipt" wide />
      </View>

      <View style={[styles.search, cardShadow(colors, isDark, true)]}>
        <View style={styles.searchBadge}><SearchIcon color={colors.primary} size={17} /></View>
        <TextInput value={query} onChangeText={setQuery} placeholder="Search by name, owner or code" placeholderTextColor={colors.placeholder} style={styles.searchInput} autoCorrect={false} />
        {query ? <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search"><CloseIcon color={colors.textSecondary} size={18} /></Pressable> : null}
      </View>

      <View style={styles.filterRow}>
        {([['status', status || 'All Status'], ['city', city || 'All City']] as const).map(([k, label]) => {
          const on = k === 'status' ? !!status : !!city;
          const fg = on ? colors.buttonText : colors.primary;
          return (
            <Pressable key={k} onPress={() => setPicker(k)} style={[styles.pillBtn, on && styles.pillBtnOn]} accessibilityRole="button">
              <Text style={[styles.pillBtnText, { color: fg }]}>{label}</Text>
              <ChevronDownIcon color={fg} size={14} />
            </Pressable>
          );
        })}
      </View>

      <View style={styles.countRow}>
        <BuildingIcon color={colors.primary} size={16} />
        <Text style={styles.countTitle}>Franchises</Text>
        <View style={styles.countBadge}><Text style={styles.countText}>{rows.length}</Text></View>
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={rows}
        keyExtractor={f => f.id}
        renderItem={({ item }) => <FranchiseCard f={item} onView={onView} onDelete={onDelete} />}
        ListHeaderComponent={header}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          list.loading ? (
            <ActivityIndicator style={styles.empty} color={colors.primary} />
          ) : list.error ? (
            <Pressable onPress={load} accessibilityRole="button">
              <Text style={styles.empty}>{list.error.message} Tap to retry.</Text>
            </Pressable>
          ) : (
            <Text style={styles.empty}>No franchises found.</Text>
          )
        }
        contentContainerStyle={listPad}
        showsVerticalScrollIndicator={false}
      />
      <PickerSheet
        visible={!!picker}
        title={picker === 'city' ? 'City' : 'Status'}
        options={sheet}
        selected={picker === 'city' ? city : status}
        onSelect={v => { (picker === 'city' ? setCity : setStatus)(v); setPicker(null); }}
        onClose={() => setPicker(null)}
      />
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },
    list: { padding: 16, paddingBottom: 32, gap: 12 },
    header: { gap: 12 },
    tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
    tile: { width: '48%', flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16 },
    tileWide: { width: '100%' },
    tileIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    tileValue: { fontSize: 19, fontWeight: '800' },
    tileLabel: { fontSize: 11, fontWeight: '600', color: c.textSecondary },

    search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 8, borderRadius: 24, backgroundColor: c.surface },
    searchBadge: { width: 32, height: 32, borderRadius: 16, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    searchInput: { flex: 1, fontSize: 14, color: c.text, paddingVertical: 0 },
    filterRow: { flexDirection: 'row', gap: 8 },
    pillBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    pillBtnOn: { backgroundColor: c.primary, borderColor: c.primary },
    pillBtnText: { fontSize: 13, fontWeight: '600' },
    countRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    countTitle: { fontSize: 16, fontWeight: '800', color: c.text },
    countBadge: { minWidth: 26, height: 22, paddingHorizontal: 8, borderRadius: 11, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    countText: { fontSize: 12, fontWeight: '800', color: c.primarySoftText },

    card: { padding: 14, borderRadius: 20, backgroundColor: c.surface, gap: 12 },
    cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 18, fontWeight: '800' },
    name: { fontSize: 16, fontWeight: '800', color: c.text },
    sub: { fontSize: 11, color: c.textSecondary, marginTop: 2, fontWeight: '600' },
    pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 26, borderRadius: 13 },
    dot: { width: 6, height: 6, borderRadius: 3 },
    pillText: { fontSize: 11, fontWeight: '800' },
    loc: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    locText: { fontSize: 13, fontWeight: '600', color: c.text },
    box: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 14, backgroundColor: c.subtleBackground },
    label: { fontSize: 10, fontWeight: '700', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: 0.3 },
    value: { fontSize: 13, fontWeight: '800', color: c.text, marginTop: 2 },

    actions: { flexDirection: 'row', gap: 10 },
    act: { flex: 1, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
    actGhost: { backgroundColor: c.errorBackground },
    actGhostText: { fontSize: 13, fontWeight: '800', color: c.error },
    actPrimary: { backgroundColor: c.primary },
    actPrimaryText: { fontSize: 13, fontWeight: '800', color: c.onPrimary },

    empty: { fontSize: 14, color: c.textSecondary, textAlign: 'center', padding: 24 },
  });

export default memo(FranchiseScreen);
