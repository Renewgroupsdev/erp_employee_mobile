import React, { memo, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { CallCenterService } from '../service/callCenterService';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { BuildingIcon, CloseIcon, GridIcon } from '../../../shared/icons/Icons';
import { cardShadow, getTint, Tint } from '../../../shared/ui/tint';
import { SearchIcon } from '../../leads/view/components/leadIcons';
import { CallRecord, CallSummary } from '../model/calls';

type TabKey = 'overview' | 'history';
const Tile = memo(({ label, value, caption, tint, icon }: { label: string; value: string; caption: string; tint: Tint; icon: string }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const t = getTint(colors, tint);
  const Icon = ICON_REGISTRY[icon] ?? GridIcon;
  return (
    <View style={[styles.tile, { backgroundColor: t.tile }]}>
      <View style={[styles.tileIcon, { backgroundColor: t.fg }]}><Icon color={colors.surface} size={16} /></View>
      <View style={styles.flex}>
        <Text style={[styles.tileValue, { color: t.fg }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
        <Text style={styles.tileLabel} numberOfLines={1}>{label}</Text>
        <Text style={styles.tileCaption} numberOfLines={1}>{caption}</Text>
      </View>
    </View>
  );
});

const Pill = memo(({ label, tint }: { label: string; tint: Tint }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const t = getTint(colors, tint);
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }]}>
      <View style={[styles.dot, { backgroundColor: t.fg }]} />
      <Text style={[styles.pillText, { color: t.fg }]}>{label}</Text>
    </View>
  );
});

const CallCard = memo(({ c, onPlay }: { c: CallRecord; onPlay: (id: string) => void }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const missed = c.status === 'Missed';
  const t = getTint(colors, missed ? 'pink' : 'green');
  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={styles.cardTop}>
        <View style={[styles.icon, { backgroundColor: t.bg }]}>
          <Text style={[styles.iconText, { color: t.fg }]}>{c.direction === 'Outbound' ? '↗' : '↙'}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={styles.name} numberOfLines={1}>{c.customer}</Text>
          <Text style={styles.sub}>{c.phone} · {c.direction}</Text>
        </View>
        <Pill label={c.status} tint={missed ? 'pink' : 'green'} />
      </View>
      <View style={styles.box}>
        <View style={styles.flex}><Text style={styles.label}>Telecaller</Text><Text style={styles.value} numberOfLines={1}>{c.telecaller}</Text></View>
        <View style={styles.flex}><Text style={styles.label}>Outcome</Text><Text style={styles.value} numberOfLines={1}>{c.outcome}</Text></View>
        <View><Text style={styles.label}>Duration</Text><Text style={styles.value}>{c.duration}</Text></View>
      </View>
      <View style={styles.footRow}>
        <View style={styles.meta}>
          <BuildingIcon color={colors.textSecondary} size={13} />
          <Text style={styles.sub}>{c.branch === '-' ? 'No branch' : c.branch} · {c.date}</Text>
        </View>
        {c.recording ? (
          <Pressable onPress={() => onPlay(c.id)} style={styles.play} accessibilityRole="button"><Text style={styles.playText}>▶  Recording</Text></Pressable>
        ) : null}
      </View>
    </View>
  );
});

/**
 * Call Center (TeleCaller): Overview and Call History tabs (calls + summary from the API).
 */
const CallCenterScreen = ({ route }: ScreenProps<'CallCenter'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const asTab = (k?: string): TabKey => (k === 'history' ? 'history' : 'overview');
  const [tab, setTab] = useState<TabKey>(asTab(route.params?.tab));
  // Drawer sub menu item tapped (Call log / Call summary), also while this screen is already open
  const wantedTab = route.params?.tab;
  const wantedAt = route.params?.at;
  useEffect(() => {
    if (wantedTab) {
      setTab(asTab(wantedTab));
    }
  }, [wantedTab, wantedAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'All' | 'Completed' | 'Missed'>('All');

  const [S, setSummary] = useState<CallSummary | null>(null);
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  const q = query.trim();

  // Overview tiles: GET calls/summary
  useEffect(() => {
    const ctrl = new AbortController();
    CallCenterService.summary(undefined, ctrl.signal).then(setSummary).catch(() => setSummary(null));
    return () => ctrl.abort();
  }, [reload]);

  // Call history: GET calls?search=&status=
  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      // 'All' = no status filter; the server expects lower case values
      CallCenterService.list({ search: q, status: filter === 'All' ? undefined : filter.toLowerCase() }, ctrl.signal)
        .then(p => {
          setCalls(p.items);
          setTotal(p.pagination?.total ?? p.items.length);
        })
        .catch(e => {
          if (!ctrl.signal.aborted) {
            setError(e instanceof Error ? e.message : 'Could not load calls.');
          }
        })
        .finally(() => {
          if (!ctrl.signal.aborted) {
            setLoading(false);
          }
        });
    }, q ? 400 : 0);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q, filter, reload]);
  const refresh = useCallback(() => setReload(x => x + 1), []);
  const onPlay = useCallback((id: string) => {
    CallCenterService.recordingUrl(id)
      .then(r => (r.url ? Linking.openURL(r.url) : Alert.alert('Recording', 'Recording is not available.')))
      .catch(e => Alert.alert('Recording', e instanceof Error ? e.message : 'Could not load recording.'));
  }, []);
  const n = (v?: number) => (v === undefined || v === null ? '-' : String(v));

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'history', label: 'Call History' },
  ];
  const pad = { padding: 16, paddingBottom: insets.bottom + 32, gap: 12 } as const;

  const overview = (
    <ScrollView contentContainerStyle={pad} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}>
      <View style={styles.tiles}>
        <Tile label="Total calls" value={n(S?.total)} caption="Last 30 days" tint="blue" icon="phone" />
        <Tile label="Inbound" value={n(S?.inbound)} caption="Customer calls" tint="primary" icon="refresh" />
        <Tile label="Outbound" value={n(S?.outbound)} caption="Telecaller calls" tint="purple" icon="target" />
        <Tile label="Answered" value={n(S?.answered)} caption={S ? `${S.answerRate}% answer rate` : '-'} tint="green" icon="check" />
        <Tile label="Missed" value={n(S?.missed)} caption="Needs attention" tint="orange" icon="clock" />
        <Tile label="Appointments" value={n(S?.appointments)} caption={S ? `${S.converted} converted · ${S.followUps} follow-ups` : '-'} tint="green" icon="calendar" />
        <Tile label="Avg talk time" value={S?.avgTalk ?? '-'} caption="Per answered call" tint="blue" icon="clock" />
      </View>

      <View style={styles.secRow}>
        <View><Text style={styles.secTitle}>Recent calls</Text><Text style={styles.sub}>Live call activity</Text></View>
        <Pressable onPress={() => setTab('history')} accessibilityRole="button"><Text style={styles.link}>View all</Text></Pressable>
      </View>
      {loading && calls.length === 0 ? <ActivityIndicator color={colors.primary} /> : null}
      {error ? <Pressable onPress={refresh}><Text style={styles.empty}>{error} Tap to retry.</Text></Pressable> : null}
      {!loading && !error && calls.length === 0 ? <Text style={styles.empty}>No calls found.</Text> : null}
      {calls.slice(0, 3).map(c => <CallCard key={c.id} c={c} onPlay={onPlay} />)}
    </ScrollView>
  );

  const history = (
    <FlatList
      data={calls}
      keyExtractor={c => c.id}
      renderItem={({ item }) => <CallCard c={item} onPlay={onPlay} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={[styles.search, cardShadow(colors, isDark, true)]}>
            <View style={styles.searchBadge}><SearchIcon color={colors.primary} size={17} /></View>
            <TextInput value={query} onChangeText={setQuery} placeholder="Search customer, phone or telecaller" placeholderTextColor={colors.placeholder} style={styles.searchInput} autoCorrect={false} />
            {query ? <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search"><CloseIcon color={colors.textSecondary} size={18} /></Pressable> : null}
          </View>
          <View style={styles.chipsRow}>
            {(['All', 'Completed', 'Missed'] as const).map(f => {
              const on = f === filter;
              return (
                <Pressable key={f} onPress={() => setFilter(f)} style={[styles.chip, on && styles.chipOn]} accessibilityRole="button">
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{f}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.countRow}>
            <Text style={styles.secTitle}>Call History</Text>
            <View style={styles.countBadge}><Text style={styles.countText}>{calls.length} of {total}</Text></View>
          </View>
        </View>
      }
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
      ListEmptyComponent={error ? <Pressable onPress={refresh}><Text style={styles.empty}>{error} Tap to retry.</Text></Pressable> : loading ? <ActivityIndicator color={colors.primary} style={{ padding: 24 }} /> : <Text style={styles.empty}>No calls found.</Text>}
      contentContainerStyle={pad}
      showsVerticalScrollIndicator={false}
    />
  );

  return (
    <View style={styles.screen}>
      <View style={styles.tabBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {tabs.map(t => {
            const on = t.key === tab;
            return (
              <Pressable key={t.key} onPress={() => setTab(t.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[styles.tab, on && styles.tabOn]}>
                <Text style={[styles.tabText, on && styles.tabTextOn]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      {tab === 'overview' ? overview : history}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },
    tabBar: { backgroundColor: c.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    tabs: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
    tab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: c.subtleBackground },
    tabOn: { backgroundColor: c.primary },
    tabText: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
    tabTextOn: { color: c.onPrimary, fontWeight: '700' },
    badge: { minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, backgroundColor: c.error, alignItems: 'center', justifyContent: 'center' },
    badgeText: { fontSize: 10, fontWeight: '800', color: '#fff' },

    tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
    tile: { width: '48%', flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16 },
    tileIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    tileValue: { fontSize: 20, fontWeight: '800' },
    tileLabel: { fontSize: 11, fontWeight: '700', color: c.text },
    tileCaption: { fontSize: 10, color: c.textSecondary },

    secRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
    secTitle: { fontSize: 16, fontWeight: '800', color: c.text },
    link: { fontSize: 13, fontWeight: '800', color: c.primary },

    header: { gap: 12, marginBottom: 2 },
    search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 8, borderRadius: 24, backgroundColor: c.surface },
    searchBadge: { width: 32, height: 32, borderRadius: 16, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    searchInput: { flex: 1, fontSize: 14, color: c.text, paddingVertical: 0 },
    chipsRow: { flexDirection: 'row', gap: 8 },
    chip: { paddingHorizontal: 14, height: 34, borderRadius: 17, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' },
    chipOn: { backgroundColor: c.primary, borderColor: c.primary },
    chipText: { fontSize: 13, fontWeight: '600', color: c.primary },
    chipTextOn: { color: c.onPrimary },
    countRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    countBadge: { minWidth: 26, height: 22, paddingHorizontal: 8, borderRadius: 11, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    countText: { fontSize: 12, fontWeight: '800', color: c.primarySoftText },

    card: { padding: 14, borderRadius: 20, backgroundColor: c.surface, gap: 12 },
    cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    iconText: { fontSize: 20, fontWeight: '800' },
    name: { fontSize: 15, fontWeight: '800', color: c.text },
    sub: { fontSize: 11, color: c.textSecondary, marginTop: 2, fontWeight: '600' },
    pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 26, borderRadius: 13 },
    dot: { width: 6, height: 6, borderRadius: 3 },
    pillText: { fontSize: 11, fontWeight: '800' },
    box: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 14, backgroundColor: c.subtleBackground },
    box2: { flex: 1, padding: 10, borderRadius: 14, backgroundColor: c.subtleBackground },
    label: { fontSize: 10, fontWeight: '700', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: 0.3 },
    value: { fontSize: 13, fontWeight: '800', color: c.text, marginTop: 2 },
    footRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    meta: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
    play: { paddingHorizontal: 12, height: 30, borderRadius: 15, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    playText: { fontSize: 12, fontWeight: '800', color: c.primarySoftText },
    roundBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },

    message: { fontSize: 13, color: c.text, lineHeight: 19 },
    actions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    act: { height: 38, borderRadius: 19, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
    actPrimary: { backgroundColor: c.primary },
    actPrimaryText: { fontSize: 13, fontWeight: '800', color: c.onPrimary },
    actSoft: { backgroundColor: c.primarySoft },
    actSoftText: { fontSize: 13, fontWeight: '800', color: c.primarySoftText },

    empty: { fontSize: 14, color: c.textSecondary, textAlign: 'center', padding: 24 },
  });

export default memo(CallCenterScreen);
