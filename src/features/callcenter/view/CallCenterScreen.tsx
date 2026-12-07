import React, { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { BellIcon, BuildingIcon, CloseIcon, GridIcon, PhoneIcon } from '../../../shared/icons/Icons';
import { cardShadow, getTint, Tint } from '../../../shared/ui/tint';
import { SearchIcon } from '../../leads/view/components/leadIcons';
import {
  CALL_SUMMARY,
  CallAlert,
  CallRecord,
  SAMPLE_ALERTS,
  SAMPLE_CALLS,
  SAMPLE_TELECALLERS,
  Telecaller,
} from '../model/calls';

type TabKey = 'overview' | 'history' | 'alerts' | 'telecallers';
const AVATAR_TINTS: Tint[] = ['blue', 'green', 'orange', 'purple', 'pink', 'primary'];
const initialsOf = (n: string) => n.split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase()).join('');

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

const CallCard = memo(({ c }: { c: CallRecord }) => {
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
          <View style={styles.play}><Text style={styles.playText}>▶  Recording</Text></View>
        ) : null}
      </View>
    </View>
  );
});

const AlertCard = memo(({ a, onState }: { a: CallAlert; onState: (id: string, s: CallAlert['state']) => void }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const tint: Tint = a.state === 'Open' ? 'orange' : a.state === 'Acknowledged' ? 'blue' : 'green';
  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={styles.cardTop}>
        <View style={[styles.icon, { backgroundColor: getTint(colors, 'orange').bg }]}><BellIcon color={getTint(colors, 'orange').fg} size={20} /></View>
        <View style={styles.flex}>
          <Text style={styles.name}>{a.title}</Text>
          <Text style={styles.sub}>{a.time}</Text>
        </View>
        <Pill label={a.state} tint={tint} />
      </View>
      <Text style={styles.message}>{a.message}</Text>
      {a.state !== 'Resolved' ? (
        <View style={styles.actions}>
          <Pressable onPress={() => Linking.openURL(`tel:${a.callbackPhone}`)} style={[styles.act, styles.actPrimary]} accessibilityRole="button">
            <PhoneIcon color={colors.onPrimary} size={15} />
            <Text style={styles.actPrimaryText}>Call back</Text>
          </Pressable>
          {a.state === 'Open' ? (
            <Pressable onPress={() => onState(a.id, 'Acknowledged')} style={[styles.act, styles.actSoft]} accessibilityRole="button"><Text style={styles.actSoftText}>Acknowledge</Text></Pressable>
          ) : null}
          <Pressable onPress={() => onState(a.id, 'Resolved')} style={[styles.act, styles.actSoft]} accessibilityRole="button"><Text style={styles.actSoftText}>Resolve</Text></Pressable>
        </View>
      ) : null}
    </View>
  );
});

const TelecallerCard = memo(({ t }: { t: Telecaller }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const av = getTint(colors, AVATAR_TINTS[Number(t.id.slice(1)) % AVATAR_TINTS.length]);
  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={styles.cardTop}>
        <View style={[styles.icon, { backgroundColor: av.bg, borderRadius: 22 }]}><Text style={[styles.iconText, { color: av.fg, fontSize: 15 }]}>{initialsOf(t.name)}</Text></View>
        <View style={styles.flex}>
          <Text style={styles.name} numberOfLines={1}>{t.name}</Text>
          <Text style={styles.sub}>{t.phone} · {t.branch}</Text>
        </View>
        <Pill label={t.online ? 'Online' : 'Offline'} tint={t.online ? 'green' : 'pink'} />
      </View>
      <View style={styles.footRow}>
        <View style={styles.box2}>
          <Text style={styles.label}>Current call</Text><Text style={styles.value}>{t.currentCall}</Text>
        </View>
        <View style={styles.box2}>
          <Text style={styles.label}>Assigned leads</Text><Text style={styles.value}>{t.leads}</Text>
        </View>
        <Pressable onPress={() => Linking.openURL(`tel:${t.phone}`)} style={styles.roundBtn} accessibilityRole="button" accessibilityLabel={`Call ${t.name}`}>
          <PhoneIcon color={colors.primary} size={17} />
        </Pressable>
      </View>
    </View>
  );
});

/**
 * Call Center (TeleCaller): Overview, Call History, Branch Alerts and Telecallers tabs.
 * Mock data now; alerts can be acknowledged / resolved on this screen.
 */
const CallCenterScreen = () => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<TabKey>('overview');
  const [alerts, setAlerts] = useState<CallAlert[]>([...SAMPLE_ALERTS]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'All' | 'Completed' | 'Missed'>('All');

  const onState = useCallback((id: string, s: CallAlert['state']) => setAlerts(l => l.map(a => (a.id === id ? { ...a, state: s } : a))), []);
  const openAlerts = alerts.filter(a => a.state === 'Open').length;
  const S = CALL_SUMMARY;

  const q = query.trim().toLowerCase();
  const calls = useMemo(
    () => SAMPLE_CALLS.filter(c => (filter === 'All' || c.status === filter) && (!q || [c.customer, c.phone, c.telecaller, c.id].some(v => v.toLowerCase().includes(q)))),
    [filter, q],
  );

  const tabs: { key: TabKey; label: string; badge?: number }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'history', label: 'Call History' },
    { key: 'alerts', label: 'Branch Alerts', badge: openAlerts },
    { key: 'telecallers', label: 'Telecallers' },
  ];
  const pad = { padding: 16, paddingBottom: insets.bottom + 32, gap: 12 } as const;

  const overview = (
    <ScrollView contentContainerStyle={pad} showsVerticalScrollIndicator={false}>
      <View style={styles.tiles}>
        <Tile label="Total calls" value={String(S.total)} caption="Last 30 days" tint="blue" icon="phone" />
        <Tile label="Inbound" value={String(S.inbound)} caption="Customer calls" tint="primary" icon="refresh" />
        <Tile label="Outbound" value={String(S.outbound)} caption="Telecaller calls" tint="purple" icon="target" />
        <Tile label="Answered" value={String(S.answered)} caption={`${S.answerRate}% answer rate`} tint="green" icon="check" />
        <Tile label="Missed" value={String(S.missed)} caption="Needs attention" tint="orange" icon="clock" />
        <Tile label="Appointments" value={String(S.appointments)} caption={`${S.converted} converted · ${S.followUps} follow-ups`} tint="green" icon="calendar" />
        <Tile label="Avg talk time" value={S.avgTalk} caption="Per answered call" tint="blue" icon="clock" />
        <Tile label="Open alerts" value={String(openAlerts)} caption="Branch head" tint="orange" icon="bell" />
      </View>

      <View style={styles.secRow}>
        <View><Text style={styles.secTitle}>Recent calls</Text><Text style={styles.sub}>Live call activity</Text></View>
        <Pressable onPress={() => setTab('history')} accessibilityRole="button"><Text style={styles.link}>View all</Text></Pressable>
      </View>
      {SAMPLE_CALLS.slice(0, 3).map(c => <CallCard key={c.id} c={c} />)}

      <View style={styles.secRow}>
        <View><Text style={styles.secTitle}>Branch alerts</Text><Text style={styles.sub}>Missed / rejected / unassigned calls</Text></View>
        <Pressable onPress={() => setTab('alerts')} accessibilityRole="button"><Text style={styles.link}>Open</Text></Pressable>
      </View>
      {alerts.slice(0, 1).map(a => <AlertCard key={a.id} a={a} onState={onState} />)}
    </ScrollView>
  );

  const history = (
    <FlatList
      data={calls}
      keyExtractor={c => c.id}
      renderItem={({ item }) => <CallCard c={item} />}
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
            <View style={styles.countBadge}><Text style={styles.countText}>{calls.length} of {S.total}</Text></View>
          </View>
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>No calls found.</Text>}
      contentContainerStyle={pad}
      showsVerticalScrollIndicator={false}
    />
  );

  const alertsView = (
    <ScrollView contentContainerStyle={pad} showsVerticalScrollIndicator={false}>
      <View><Text style={styles.secTitle}>Branch Head Alerts</Text><Text style={styles.sub}>Escalations generated by missed or rejected calls.</Text></View>
      {alerts.length === 0 ? <Text style={styles.empty}>No alerts.</Text> : alerts.map(a => <AlertCard key={a.id} a={a} onState={onState} />)}
    </ScrollView>
  );

  const telecallers = (
    <FlatList
      data={SAMPLE_TELECALLERS}
      keyExtractor={t => t.id}
      renderItem={({ item }) => <TelecallerCard t={item} />}
      ListHeaderComponent={
        <View style={styles.countRow}>
          <Text style={styles.secTitle}>Telecallers</Text>
          <View style={styles.countBadge}><Text style={styles.countText}>{SAMPLE_TELECALLERS.length} agents</Text></View>
        </View>
      }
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
                {t.badge ? <View style={styles.badge}><Text style={styles.badgeText}>{t.badge}</Text></View> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      {tab === 'overview' ? overview : tab === 'history' ? history : tab === 'alerts' ? alertsView : telecallers}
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
