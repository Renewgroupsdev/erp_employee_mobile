import React, { memo, useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Linking, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { BuildingIcon, CloseIcon, GridIcon, PhoneIcon } from '../../../shared/icons/Icons';
import { PickerOption, PickerSheet } from '../../../shared/ui/PickerSheet';
import { cardShadow, getTint, Tint } from '../../../shared/ui/tint';
import { ChevronDownIcon, PlusIcon, SearchIcon } from '../../leads/view/components/leadIcons';
import {
  Candidate,
  CandidateStage,
  formatRupees,
  ManpowerRequest,
  ManpowerStatus,
  Vacancy,
} from '../model/hr';
import { HrService } from '../service/hrService';
import { useHrLoad } from '../viewmodel/useHrLoad';
import HrFormModal from './HrFormModal';
import HrStatus from './HrStatus';

type Mode = 'requests' | 'vacancies' | 'candidates';
const MODES: { key: Mode; label: string }[] = [
  { key: 'requests', label: 'Requests' },
  { key: 'vacancies', label: 'Vacancies' },
  { key: 'candidates', label: 'Candidates' },
];
const STATUS_TINT: Record<ManpowerStatus, Tint> = { Pending: 'orange', Approved: 'green', Rejected: 'pink' };
const STAGE_TINT: Record<CandidateStage, Tint> = { Applied: 'blue', Screening: 'purple', Interview: 'orange', Offer: 'green' };
const STAGES = Object.keys(STAGE_TINT) as CandidateStage[];
const AVATAR_TINTS: Tint[] = ['primary', 'green', 'orange', 'purple', 'pink', 'blue'];
const numOf = (id: string) => Number(String(id).replace(/\D/g, '')) || 0;
const initialsOf = (n: string) => n.split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase()).join('');

const Tile = memo(({ label, value, tint, icon }: { label: string; value: string; tint: Tint; icon: string }) => {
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

const RequestCard = memo(({ r, onAct }: { r: ManpowerRequest; onAct: (id: string, s: ManpowerStatus) => void }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const t = getTint(colors, STATUS_TINT[r.status]);
  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={styles.cardTop}>
        <View style={[styles.icon, { backgroundColor: t.bg }]}>
          {React.createElement(ICON_REGISTRY.user ?? GridIcon, { color: t.fg, size: 20 })}
        </View>
        <View style={styles.flex}>
          <Text style={styles.title} numberOfLines={1}>{r.designation}</Text>
          <Text style={styles.sub}>{r.reqNo}</Text>
        </View>
        <Pill label={r.status} tint={STATUS_TINT[r.status]} />
      </View>

      <View style={styles.metaRow}>
        <View style={styles.meta}><BuildingIcon color={colors.primary} size={13} /><Text style={styles.metaText}>{r.branch}</Text></View>
        <View style={styles.tag}><Text style={styles.tagText}>{r.department}</Text></View>
      </View>

      <View style={styles.box}>
        <View style={styles.flex}><Text style={styles.label}>Positions</Text><Text style={styles.value}>{r.positions}</Text></View>
        <View style={styles.flex2}><Text style={styles.label}>Budget / month</Text><Text style={styles.value}>{formatRupees(r.budgetMin)} - {formatRupees(r.budgetMax)}</Text></View>
        <View style={styles.flex}><Text style={styles.label}>Total</Text><Text style={styles.value}>{formatRupees(r.monthlyTotal)}</Text></View>
      </View>
      {r.requestedBy ? <Text style={styles.sub}>Requested by {r.requestedBy}</Text> : null}

      {r.status === 'Pending' ? (
        <View style={styles.actions}>
          <Pressable onPress={() => onAct(r.id, 'Rejected')} style={[styles.act, styles.actGhost]} accessibilityRole="button"><Text style={styles.actGhostText}>Reject</Text></Pressable>
          <Pressable onPress={() => onAct(r.id, 'Approved')} style={[styles.act, styles.actPrimary]} accessibilityRole="button"><Text style={styles.actPrimaryText}>Approve</Text></Pressable>
        </View>
      ) : null}
    </View>
  );
});

const VacancyCard = memo(({ v }: { v: Vacancy }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={styles.cardTop}>
        <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
          {React.createElement(ICON_REGISTRY.target ?? GridIcon, { color: colors.primary, size: 20 })}
        </View>
        <View style={styles.flex}>
          <Text style={styles.title} numberOfLines={1}>{v.title}</Text>
          <Text style={styles.sub}>{v.branch} · Posted {v.posted}</Text>
        </View>
        <Pill label="Open" tint="green" />
      </View>
      <View style={styles.box}>
        <View style={styles.flex}><Text style={styles.label}>Positions</Text><Text style={styles.value}>{v.positions}</Text></View>
        <View style={styles.flex}><Text style={styles.label}>Applicants</Text><Text style={styles.value}>{v.applicants}</Text></View>
      </View>
      <View style={styles.metaRow}>
        {(v.portals ?? []).map(p => <View key={p} style={styles.tag}><Text style={styles.tagText}>{p}</Text></View>)}
      </View>
    </View>
  );
});

const CandidateCard = memo(({ c, onStage }: { c: Candidate; onStage: (c: Candidate) => void }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const av = getTint(colors, AVATAR_TINTS[numOf(c.id) % AVATAR_TINTS.length]);
  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={styles.cardTop}>
        <View style={[styles.avatar, { backgroundColor: av.bg }]}><Text style={[styles.avatarText, { color: av.fg }]}>{initialsOf(c.name)}</Text></View>
        <View style={styles.flex}>
          <Text style={styles.title} numberOfLines={1}>{c.name}</Text>
          <Text style={styles.sub}>{[c.role, c.experience].filter(Boolean).join(' · ') || '-'}</Text>
        </View>
        <Pressable onPress={() => onStage(c)} accessibilityRole="button" accessibilityLabel="Change stage"><Pill label={c.stage} tint={STAGE_TINT[c.stage] ?? 'blue'} /></Pressable>
      </View>
      <View style={styles.footRow}>
        {c.source ? <View style={styles.tag}><Text style={styles.tagText}>via {c.source}</Text></View> : <View />}
        <Pressable onPress={() => Linking.openURL(`tel:${c.mobile}`)} style={styles.call} accessibilityRole="button">
          <PhoneIcon color={colors.primary} size={14} />
          <Text style={styles.callText}>{c.mobile}</Text>
        </Pressable>
      </View>
    </View>
  );
});

/**
 * Recruitment tab: Requests / Vacancies / Candidates switch, four stat tiles,
 * search + status filter and one card per record. Manpower requests can be approved here.
 */
const RecruitmentTab = () => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const listPad = [styles.list, { paddingBottom: insets.bottom + 32 }];
  const [mode, setMode] = useState<Mode>('requests');
  // GET hr/manpower-requests, hr/vacancies, hr/candidates
  const reqLoad = useHrLoad(signal => HrService.manpowerRequests({ perPage: 100 }, signal), []);
  const vacLoad = useHrLoad(signal => HrService.vacancies({ perPage: 100 }, signal), []);
  const candLoad = useHrLoad(signal => HrService.candidates({ perPage: 100 }, signal), []);
  const requests = useMemo(() => reqLoad.data?.items ?? [], [reqLoad.data]);
  const vacancies = useMemo(() => vacLoad.data?.items ?? [], [vacLoad.data]);
  const candidates = useMemo(() => candLoad.data?.items ?? [], [candLoad.data]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [picker, setPicker] = useState(false);
  const [adding, setAdding] = useState(false);
  const [stageFor, setStageFor] = useState<Candidate | null>(null);

  // POST hr/manpower-requests/{id}/approve | reject
  const act = useCallback(
    async (id: string, s: ManpowerStatus) => {
      try {
        await HrService.decideManpower(id, s === 'Approved' ? 'approve' : 'reject');
        reqLoad.setData(d => (d ? { ...d, items: d.items.map(r => (r.id === id ? { ...r, status: s } : r)) } : d));
      } catch (e) {
        Alert.alert('Could not update', e instanceof Error ? e.message : 'Try again.');
      }
    },
    [reqLoad.setData], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // PUT hr/candidates/{id}
  const changeStage = useCallback(
    async (c: Candidate, stage: CandidateStage) => {
      if (stage === c.stage) {
        return;
      }
      try {
        await HrService.setCandidateStage(c.id, stage);
        candLoad.setData(d => (d ? { ...d, items: d.items.map(x => (x.id === c.id ? { ...x, stage } : x)) } : d));
      } catch (e) {
        Alert.alert('Could not update', e instanceof Error ? e.message : 'Try again.');
      }
    },
    [candLoad.setData], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const approved = requests.filter(r => r.status === 'Approved');
  const q = query.trim().toLowerCase();

  const reqRows = useMemo(
    () => requests.filter(r => (!status || r.status === status) && (!q || [r.reqNo, r.designation, r.branch].some(v => v.toLowerCase().includes(q)))),
    [requests, status, q],
  );
  const vacRows = useMemo(() => vacancies.filter(v => !q || [v.title, v.branch].some(x => x.toLowerCase().includes(q))), [vacancies, q]);
  const candRows = useMemo(() => candidates.filter(c => !q || [c.name, c.role].some(x => x.toLowerCase().includes(q))), [candidates, q]);

  const sheet: PickerOption[] = [{ value: '', label: 'All Status' }, ...(['Pending', 'Approved', 'Rejected'] as const).map(v => ({ value: v, label: v }))];
  const total = mode === 'requests' ? reqRows.length : mode === 'vacancies' ? vacRows.length : candRows.length;

  const header = (
    <View style={styles.header}>
      <View style={styles.segment}>
        {MODES.map(m => {
          const on = m.key === mode;
          return (
            <Pressable key={m.key} onPress={() => setMode(m.key)} style={[styles.seg, on && styles.segOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
              <Text style={[styles.segText, on && styles.segTextOn]} numberOfLines={1}>{m.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.tiles}>
        <Tile label="Pending requests" value={String(requests.filter(r => r.status === 'Pending').length)} tint="orange" icon="clock" />
        <Tile label="Open positions" value={String(approved.reduce((s, r) => s + r.positions, 0))} tint="blue" icon="idCard" />
        <Tile label="Total applicants" value={String(candidates.length)} tint="purple" icon="users" />
        <Tile label="Open budget / month" value={formatRupees(approved.reduce((s, r) => s + r.monthlyTotal, 0))} tint="green" icon="receipt" />
      </View>

      <View style={[styles.search, cardShadow(colors, isDark, true)]}>
        <View style={styles.searchBadge}><SearchIcon color={colors.primary} size={17} /></View>
        <TextInput value={query} onChangeText={setQuery} placeholder="Search request no, designation or branch" placeholderTextColor={colors.placeholder} style={styles.searchInput} autoCorrect={false} />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search"><CloseIcon color={colors.textSecondary} size={18} /></Pressable>
        ) : null}
      </View>

      <View style={styles.filterRow}>
        {mode === 'requests' ? (
          <Pressable onPress={() => setPicker(true)} style={[styles.pillBtn, !!status && styles.pillBtnOn]} accessibilityRole="button">
            <Text style={[styles.pillBtnText, { color: status ? colors.buttonText : colors.primary }]}>{status || 'All Status'}</Text>
            <ChevronDownIcon color={status ? colors.buttonText : colors.primary} size={14} />
          </Pressable>
        ) : <View />}
        {mode === 'requests' ? (
          <Pressable onPress={() => setAdding(true)} style={styles.apply} accessibilityRole="button">
            <PlusIcon color={colors.onPrimary} size={14} strokeWidth={2.8} />
            <Text style={styles.applyText}>Add Request</Text>
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.count}>{total} records</Text>
    </View>
  );

  const cur = mode === 'requests' ? reqLoad : mode === 'vacancies' ? vacLoad : candLoad;
  const common = {
    ListHeaderComponent: header,
    contentContainerStyle: listPad,
    showsVerticalScrollIndicator: false,
    ListEmptyComponent: cur.loading || cur.error ? <HrStatus loading={cur.loading} error={cur.error} onRetry={cur.reload} /> : <Text style={styles.empty}>No records found.</Text>,
    refreshControl: <RefreshControl refreshing={cur.refreshing} onRefresh={cur.refresh} />,
  };

  return (
    <>
      {mode === 'requests' ? (
        <FlatList data={reqRows} keyExtractor={r => r.id} renderItem={({ item }) => <RequestCard r={item} onAct={act} />} {...common} />
      ) : mode === 'vacancies' ? (
        <FlatList data={vacRows} keyExtractor={v => v.id} renderItem={({ item }) => <VacancyCard v={item} />} {...common} />
      ) : (
        <FlatList data={candRows} keyExtractor={c => c.id} renderItem={({ item }) => <CandidateCard c={item} onStage={setStageFor} />} {...common} />
      )}
      <PickerSheet visible={!!stageFor} title="Move to stage" options={STAGES.map(v => ({ value: v, label: v }))} selected={stageFor?.stage ?? ''} onSelect={v => stageFor && changeStage(stageFor, v as CandidateStage)} onClose={() => setStageFor(null)} />
      {/* GET hr/manpower-requests/form + POST hr/manpower-requests */}
      <HrFormModal
        visible={adding}
        title="Add Request"
        loadForm={HrService.manpowerForm}
        onSubmit={async body => {
          await HrService.createManpowerRequest(body);
          reqLoad.reload();
        }}
        onClose={() => setAdding(false)}
      />
      <PickerSheet visible={picker} title="Status" options={sheet} selected={status} onSelect={v => { setStatus(v); setPicker(false); }} onClose={() => setPicker(false)} />
    </>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    flex2: { flex: 2 },
    list: { padding: 16, paddingBottom: 32, gap: 12 },
    header: { gap: 12 },
    segment: { flexDirection: 'row', padding: 4, borderRadius: 16, backgroundColor: c.mutedChip },
    seg: { flex: 1, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    segOn: { backgroundColor: c.surface, elevation: 2, shadowColor: c.shadow, shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
    segText: { fontSize: 12, fontWeight: '700', color: c.textSecondary },
    segTextOn: { color: c.primary },

    tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
    tile: { width: '48%', flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16 },
    tileIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    tileValue: { fontSize: 19, fontWeight: '800' },
    tileLabel: { fontSize: 11, fontWeight: '600', color: c.textSecondary },

    search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 8, borderRadius: 24, backgroundColor: c.surface },
    searchBadge: { width: 32, height: 32, borderRadius: 16, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    searchInput: { flex: 1, fontSize: 14, color: c.text, paddingVertical: 0 },
    filterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    pillBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    pillBtnOn: { backgroundColor: c.primary, borderColor: c.primary },
    pillBtnText: { fontSize: 13, fontWeight: '600' },
    apply: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: c.primary },
    applyText: { fontSize: 13, fontWeight: '800', color: c.onPrimary },
    count: { fontSize: 12, fontWeight: '600', color: c.textSecondary },

    card: { padding: 14, borderRadius: 20, backgroundColor: c.surface, gap: 12 },
    cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 14, fontWeight: '800' },
    title: { fontSize: 15, fontWeight: '800', color: c.text },
    sub: { fontSize: 11, color: c.textSecondary, marginTop: 2, fontWeight: '600' },
    pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 26, borderRadius: 13 },
    dot: { width: 6, height: 6, borderRadius: 3 },
    pillText: { fontSize: 11, fontWeight: '800' },
    metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    metaText: { fontSize: 13, fontWeight: '700', color: c.text },
    tag: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, backgroundColor: c.primarySoft },
    tagText: { fontSize: 11, fontWeight: '700', color: c.primarySoftText },
    box: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 14, backgroundColor: c.subtleBackground },
    label: { fontSize: 10, fontWeight: '700', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: 0.3 },
    value: { fontSize: 13, fontWeight: '800', color: c.text, marginTop: 2 },

    actions: { flexDirection: 'row', gap: 10 },
    act: { flex: 1, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    actGhost: { backgroundColor: c.errorBackground },
    actGhostText: { fontSize: 13, fontWeight: '800', color: c.error },
    actPrimary: { backgroundColor: c.primary },
    actPrimaryText: { fontSize: 13, fontWeight: '800', color: c.onPrimary },

    footRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    call: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 32, borderRadius: 16, backgroundColor: c.primarySoft },
    callText: { fontSize: 12, fontWeight: '800', color: c.primarySoftText },

    empty: { fontSize: 14, color: c.textSecondary, textAlign: 'center', padding: 24 },
  });

export default memo(RecruitmentTab);
