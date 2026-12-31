import React, { memo, useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError, isoToDisplay, Page } from '../../../core/api';
import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { CloseIcon } from '../../../shared/icons/Icons';
import { PickerOption, PickerSheet } from '../../../shared/ui/PickerSheet';
import { cardShadow, getTint, Tint } from '../../../shared/ui/tint';
import { ChevronDownIcon, PlusIcon, SearchIcon } from '../../leads/view/components/leadIcons';
import { isOverdue, TASK_STATUSES, taskSummary, TaskStatus, TeamTask, teamProgress } from '../model/tasks';
import { HrService } from '../service/hrService';
import { useEmployeeDirectory, useHrLoad } from '../viewmodel/useHrLoad';
import HrStatus from './HrStatus';
import TaskFormModal from './TaskFormModal';

type Quick = '' | 'progress' | 'pending' | 'overdue' | 'done';

const STATUS_TINT: Record<TaskStatus, Tint> = { 'Not started': 'purple', 'In progress': 'orange', Completed: 'green', Blocked: 'pink' };

/** "All months" + the last 12 months; value = "YYYY-MM" for GET hr/tasks?month= */
const monthOptions = (): PickerOption[] => [
  { value: '', label: 'All months' },
  ...Array.from({ length: 12 }, (_, i) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    return {
      value: `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}`,
      label: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    };
  }),
];

const initialsOf = (n: string) => n.split(/[\s.]+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('');

const matches = (t: TeamTask, quick: Quick) =>
  !quick ||
  (quick === 'progress' && t.status === 'In progress') ||
  (quick === 'pending' && t.status === 'Not started') ||
  (quick === 'done' && t.status === 'Completed') ||
  (quick === 'overdue' && isOverdue(t));

const TaskCard = memo(({ task, onStatus }: { task: TeamTask; onStatus: (t: TeamTask) => void }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const t = getTint(colors, STATUS_TINT[task.status] ?? 'blue');
  const late = isOverdue(task);
  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={[styles.accent, { backgroundColor: late ? colors.error : t.fg }]} />
      <View style={styles.cardBody}>
        <View style={styles.row}>
          <View style={styles.typeChip}><Text style={styles.typeText}>{task.taskType}</Text></View>
          <View style={styles.flex} />
          <Pressable onPress={() => onStatus(task)} style={[styles.status, { backgroundColor: t.bg }]} accessibilityRole="button" accessibilityLabel={`Change status, now ${task.status}`}>
            <Text style={[styles.statusText, { color: t.fg }]}>{task.status}</Text>
            <ChevronDownIcon color={t.fg} size={12} />
          </Pressable>
        </View>
        <Text style={styles.title}>{task.title}</Text>
        {task.resultMetric ? <Text style={styles.metric}>↗ {task.resultMetric}</Text> : null}
        {task.notes ? <Text style={styles.sub}>{task.notes}</Text> : null}
        <View style={styles.row}>
          <View style={styles.miniAvatar}><Text style={styles.miniAvatarText}>{initialsOf(task.employeeName)}</Text></View>
          <Text style={[styles.sub, styles.flex]} numberOfLines={1}>{task.employeeName} · {task.branch}</Text>
          <Text style={[styles.due, late && { color: colors.error }]}>{late ? 'Overdue · ' : 'Due '}{isoToDisplay(task.dueDate)}</Text>
        </View>
      </View>
    </View>
  );
});

/**
 * Tasks & Tracking tab: completion card (tap a count to filter), team progress (tap a person) and task cards.
 * GET hr/tasks?month=  |  GET hr/tasks/form + POST hr/tasks  |  PUT hr/tasks/{id} { status }
 */
const TasksTab = () => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const [months] = useState(monthOptions);
  const [month, setMonth] = useState(months[1].value);
  const [monthPicker, setMonthPicker] = useState(false);
  const load = useHrLoad(
    signal =>
      HrService.tasks(month || undefined, signal).catch(e => {
        // hr/tasks not on the server yet: show the empty screen, not an error
        if (e instanceof ApiError && e.status === 404) {
          return { items: [] } as unknown as Page<TeamTask>;
        }
        throw e;
      }),
    [month],
  );
  const dir = useEmployeeDirectory();
  const all = useMemo(() => load.data?.items ?? [], [load.data]);

  const [branch, setBranch] = useState('');
  const [person, setPerson] = useState('');
  const [quick, setQuick] = useState<Quick>('');
  const [query, setQuery] = useState('');
  const [branchPicker, setBranchPicker] = useState(false);
  const [editing, setEditing] = useState<TeamTask | null>(null);
  const [adding, setAdding] = useState(false);

  const branches = useMemo(() => Array.from(new Set(all.map(t => t.branch).filter(Boolean))).sort(), [all]);
  const inBranch = useMemo(() => all.filter(t => !branch || t.branch === branch), [all, branch]);
  const sum = taskSummary(inBranch);
  const team = teamProgress(inBranch);
  const q = query.trim().toLowerCase();
  const rows = inBranch.filter(
    t =>
      (!person || String(t.employeeId) === person) &&
      matches(t, quick) &&
      (!q || [t.title, t.employeeName, t.taskType].some(v => v?.toLowerCase().includes(q))),
  );

  const changeStatus = useCallback(
    async (status: string) => {
      const task = editing;
      setEditing(null);
      if (!task || task.status === status) {
        return;
      }
      try {
        await HrService.setTaskStatus(task.id, status as TaskStatus);
        load.setData(d => (d ? { ...d, items: d.items.map(r => (r.id === task.id ? { ...r, status: status as TaskStatus } : r)) } : d));
      } catch (e) {
        Alert.alert('Could not update', e instanceof Error ? e.message : 'Try again.');
      }
    },
    [editing, load.setData], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const counts: { key: Quick; label: string; value: number; color: string }[] = [
    { key: 'done', label: 'Completed', value: sum.done, color: colors.successText },
    { key: 'progress', label: 'In progress', value: sum.inProgress, color: getTint(colors, 'orange').fg },
    { key: 'pending', label: 'Not started', value: sum.notStarted, color: getTint(colors, 'purple').fg },
    { key: 'overdue', label: 'Overdue', value: sum.overdue, color: colors.error },
  ];

  const header = (
    <View style={styles.header}>
      <View style={styles.row}>
        <Pressable onPress={() => setMonthPicker(true)} style={styles.pillBtn} accessibilityRole="button">
          <Text style={styles.pillText}>{months.find(m => m.value === month)?.label}</Text>
          <ChevronDownIcon color={colors.link} size={14} />
        </Pressable>
        <Pressable onPress={() => setBranchPicker(true)} style={styles.pillBtn} accessibilityRole="button">
          <Text style={styles.pillText}>{branch || 'All branches'}</Text>
          <ChevronDownIcon color={colors.link} size={14} />
        </Pressable>
      </View>

      <Pressable onPress={() => setAdding(true)} style={styles.add} accessibilityRole="button">
        <PlusIcon color={colors.onPrimary} size={14} strokeWidth={2.8} />
        <Text style={styles.addText}>Add task</Text>
      </Pressable>

      <View style={styles.hero}>
        <View style={styles.row}>
          <View style={styles.flex}>
            <Text style={styles.heroLabel}>Completion</Text>
            <Text style={styles.heroValue}>{sum.percent}%</Text>
            <Text style={styles.heroLabel}>{sum.done} of {sum.total} done · {sum.blocked} blocked</Text>
          </View>
          <View style={styles.result}>
            <Text style={styles.resultValue}>{sum.rated ? `${sum.achieved}/${sum.rated}` : '–'}</Text>
            <Text style={styles.heroLabel}>{sum.rated ? 'Results achieved' : 'None rated yet'}</Text>
          </View>
        </View>
        <View style={styles.heroTrack}><View style={[styles.heroFill, { width: `${sum.percent}%` }]} /></View>
      </View>

      <View style={styles.counts}>
        {counts.map(c => {
          const on = quick === c.key;
          return (
            <Pressable key={c.key} onPress={() => setQuick(on ? '' : c.key)} style={[styles.count, on && styles.countOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
              <Text style={[styles.countValue, { color: c.color }]}>{c.value}</Text>
              <Text style={styles.countLabel} numberOfLines={1}>{c.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {team.length ? (
        <>
          <Text style={styles.section}>Team progress</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.team}>
            {team.map(m => {
              const on = person === m.employeeId;
              return (
                <Pressable key={m.employeeId} onPress={() => setPerson(on ? '' : m.employeeId)} style={[styles.member, on && styles.countOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                  <View style={styles.row}>
                    <View style={styles.miniAvatar}><Text style={styles.miniAvatarText}>{initialsOf(m.name)}</Text></View>
                    <View style={styles.flex} />
                    <Text style={styles.percent}>{m.percent}%</Text>
                  </View>
                  <Text style={styles.memberName} numberOfLines={1}>{m.name}</Text>
                  <Text style={styles.sub} numberOfLines={1}>{m.designation}</Text>
                  <View style={styles.track}><View style={[styles.fill, { width: `${m.percent}%` }]} /></View>
                  <Text style={styles.sub}>{m.done}/{m.total} tasks</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </>
      ) : null}

      <View style={[styles.search, cardShadow(colors, isDark, true)]}>
        <SearchIcon color={colors.link} size={17} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Search task, person or type" placeholderTextColor={colors.placeholder} style={styles.searchInput} autoCorrect={false} />
        {query ? <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search"><CloseIcon color={colors.textSecondary} size={18} /></Pressable> : null}
      </View>
      <Text style={styles.section}>Tasks ({rows.length})</Text>
    </View>
  );

  const branchOptions: PickerOption[] = [{ value: '', label: 'All branches' }, ...branches.map(b => ({ value: b, label: b }))];

  return (
    <>
      <FlatList
        data={rows}
        keyExtractor={t => String(t.id)}
        renderItem={({ item }) => <TaskCard task={item} onStatus={setEditing} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          load.loading || load.error ? <HrStatus loading={load.loading} error={load.error} onRetry={load.reload} /> : <Text style={styles.empty}>No tasks found.</Text>
        }
        refreshControl={<RefreshControl refreshing={load.refreshing} onRefresh={load.refresh} />}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      />
      <TaskFormModal
        visible={adding}
        employees={dir.list}
        onSubmit={async body => {
          await HrService.createTask(body);
          load.reload();
        }}
        onClose={() => setAdding(false)}
      />
      <PickerSheet visible={monthPicker} title="Month" options={months} selected={month} onSelect={v => { setMonth(v); setPerson(''); setMonthPicker(false); }} onClose={() => setMonthPicker(false)} />
      <PickerSheet visible={branchPicker} title="Branch" options={branchOptions} selected={branch} onSelect={v => { setBranch(v); setPerson(''); setBranchPicker(false); }} onClose={() => setBranchPicker(false)} />
      <PickerSheet visible={!!editing} title="Status" options={TASK_STATUSES.map(s => ({ value: s, label: s }))} selected={editing?.status ?? ''} onSelect={changeStatus} onClose={() => setEditing(null)} />
    </>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    list: { padding: 16, gap: 12 },
    header: { gap: 12 },

    pillBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    pillText: { fontSize: 13, fontWeight: '600', color: c.link },
    add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 44, borderRadius: 22, backgroundColor: c.primary },
    addText: { fontSize: 13, fontWeight: '800', color: c.onPrimary },

    hero: { padding: 16, borderRadius: 22, backgroundColor: c.primary, gap: 12 },
    heroLabel: { fontSize: 12, fontWeight: '600', color: c.onPrimary, opacity: 0.85 },
    heroValue: { fontSize: 36, fontWeight: '800', color: c.onPrimary },
    result: { alignItems: 'flex-end' },
    resultValue: { fontSize: 24, fontWeight: '800', color: c.onPrimary },
    heroTrack: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
    heroFill: { height: 8, borderRadius: 4, backgroundColor: c.onPrimary },

    counts: { flexDirection: 'row', gap: 8 },
    count: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    countOn: { borderColor: c.primary, borderWidth: 2 },
    countValue: { fontSize: 20, fontWeight: '800' },
    countLabel: { fontSize: 10, fontWeight: '700', color: c.textSecondary, marginTop: 2 },

    section: { fontSize: 15, fontWeight: '800', color: c.text },
    team: { gap: 10 },
    member: { width: 150, padding: 12, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, gap: 4 },
    memberName: { fontSize: 13, fontWeight: '800', color: c.text },
    percent: { fontSize: 16, fontWeight: '800', color: c.link },
    track: { height: 5, borderRadius: 3, backgroundColor: c.mutedChip, overflow: 'hidden', marginTop: 4 },
    fill: { height: 5, borderRadius: 3, backgroundColor: c.primary },
    miniAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    miniAvatarText: { fontSize: 10, fontWeight: '800', color: c.primarySoftText },

    search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 46, paddingHorizontal: 14, borderRadius: 23, backgroundColor: c.surface },
    searchInput: { flex: 1, fontSize: 14, color: c.text, paddingVertical: 0 },

    card: { flexDirection: 'row', borderRadius: 18, backgroundColor: c.surface, overflow: 'hidden' },
    accent: { width: 5 },
    cardBody: { flex: 1, padding: 14, gap: 8 },
    typeChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: c.primarySoft },
    typeText: { fontSize: 11, fontWeight: '700', color: c.primarySoftText },
    status: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, height: 28, borderRadius: 14 },
    statusText: { fontSize: 11, fontWeight: '800' },
    title: { fontSize: 15, fontWeight: '800', color: c.text },
    metric: { fontSize: 12, fontWeight: '700', color: c.successText },
    sub: { fontSize: 11, fontWeight: '600', color: c.textSecondary },
    due: { fontSize: 11, fontWeight: '700', color: c.textSecondary },
    empty: { fontSize: 14, color: c.textSecondary, textAlign: 'center', padding: 24 },
  });

export default memo(TasksTab);
