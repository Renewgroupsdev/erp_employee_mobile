import React, { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { PhoneIcon } from '../../../shared/icons/Icons';
import { FilterChips, SearchField, StatCardData, StatCards } from '../../../shared/ui/list/ListParts';
import { cardShadow, getTint } from '../../../shared/ui/tint';
import { PlusIcon } from '../../leads/view/components/leadIcons';
import { initialsOf } from '../../leads/model/leads.utils';
import {
  addDays,
  Appointment,
  AppointmentStatus,
  dateKey,
  formatTime,
  fromKey,
  sortByTime,
  startOfWeek,
  STATUS_LABELS,
  STATUS_TINT,
  useAppointments,
} from '../model/appointments';

type View_ = 'calendar' | 'list';
type Filter = 'all' | AppointmentStatus;

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'scheduled', label: 'Scheduled' },
  { key: 'inProgress', label: 'In progress' },
  { key: 'converted', label: 'Converted' },
  { key: 'cancelled', label: 'Cancelled' },
];

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const call = (phone: string) => {
  Linking.openURL(`tel:${phone}`).catch(() => undefined);
};

const weekTitle = (start: Date) => {
  const end = addDays(start, 6);
  const month = (d: Date) => d.toLocaleDateString('en-IN', { month: 'short' });
  return start.getMonth() === end.getMonth()
    ? `${month(start)} ${start.getDate()} - ${end.getDate()}, ${end.getFullYear()}`
    : `${month(start)} ${start.getDate()} - ${month(end)} ${end.getDate()}, ${end.getFullYear()}`;
};

/**
 * Appointments: count cards, a Calendar / List switch, search and status chips.
 * Calendar = a week strip + that day's visits. List = every visit in order. No export.
 */
const AppointmentsScreen = ({ navigation }: ScreenProps<'Appointments'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const all = useAppointments();

  const [mode, setMode] = useState<View_>('calendar');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState(() => dateKey(new Date()));

  const todayKey = dateKey(new Date());
  const weekStart = useMemo(() => startOfWeek(fromKey(selected)), [selected]);

  const cards: StatCardData[] = useMemo(() => {
    const converted = all.filter(a => a.status === 'converted').length;
    const percent = all.length ? Math.round((converted / all.length) * 100) : 0;
    return [
      { key: 'today', label: "Today's", value: `${all.filter(a => a.date === todayKey && a.status !== 'cancelled').length}`, hint: 'Visits booked today', tint: 'primary' },
      { key: 'sched', label: 'Scheduled', value: `${all.filter(a => a.status === 'scheduled').length}`, hint: 'Waiting for consultation', tint: 'blue' },
      { key: 'prog', label: 'In progress', value: `${all.filter(a => a.status === 'inProgress').length}`, hint: 'Consultation / invoice', tint: 'orange' },
      { key: 'conv', label: 'Converted', value: `${converted}`, hint: `${percent}% of appointments`, tint: 'green' },
    ];
  }, [all, todayKey]);

  const countByDay = useMemo(() => {
    const map: Record<string, number> = {};
    all.forEach(a => {
      if (a.status !== 'cancelled') {
        map[a.date] = (map[a.date] ?? 0) + 1;
      }
    });
    return map;
  }, [all]);

  const data = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = all.filter(
      a =>
        (filter === 'all' || a.status === filter) &&
        (!q || a.name.toLowerCase().includes(q) || a.phone.includes(q) || a.id.toLowerCase().includes(q)),
    );
    return sortByTime(mode === 'calendar' ? base.filter(a => a.date === selected) : base);
  }, [all, query, filter, mode, selected]);

  const openAdd = useCallback(() => navigation.navigate('AddAppointment'), [navigation]);
  const renderItem = useCallback(
    ({ item }: { item: Appointment }) => <AppointmentCard item={item} showDate={mode === 'list'} />,
    [mode],
  );

  const header = (
    <View style={styles.headerWrap}>
      <StatCards cards={cards} />

      <View style={styles.switchWrap}>
        <View style={styles.switch}>
          {(['calendar', 'list'] as const).map(m => {
            const active = mode === m;
            return (
              <Pressable
                key={m}
                onPress={() => setMode(m)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[styles.switchItem, active && styles.switchItemActive]}
              >
                <Text style={[styles.switchText, active && styles.switchTextActive]}>
                  {m === 'calendar' ? 'Calendar' : 'List'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <SearchField value={query} onChange={setQuery} placeholder="Search customer, phone or ID" />
      <FilterChips options={FILTERS} value={filter} onChange={setFilter} />

      {mode === 'calendar' && (
        <View style={[styles.week, cardShadow(colors, isDark, false)]}>
          <View style={styles.weekTop}>
            <Pressable
              onPress={() => setSelected(todayKey)}
              accessibilityRole="button"
              style={styles.todayBtn}
            >
              <Text style={styles.todayText}>Today</Text>
            </Pressable>
            <Text style={styles.weekTitle} numberOfLines={1}>
              {weekTitle(weekStart)}
            </Text>
            <View style={styles.arrows}>
              <Pressable
                onPress={() => setSelected(dateKey(addDays(fromKey(selected), -7)))}
                accessibilityRole="button"
                accessibilityLabel="Previous week"
                hitSlop={8}
                style={styles.arrowBtn}
              >
                <Text style={styles.arrowText}>‹</Text>
              </Pressable>
              <Pressable
                onPress={() => setSelected(dateKey(addDays(fromKey(selected), 7)))}
                accessibilityRole="button"
                accessibilityLabel="Next week"
                hitSlop={8}
                style={styles.arrowBtn}
              >
                <Text style={styles.arrowText}>›</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.days}>
            {Array.from({ length: 7 }, (_, i) => {
              const d = addDays(weekStart, i);
              const key = dateKey(d);
              const active = key === selected;
              const count = countByDay[key] ?? 0;
              return (
                <Pressable
                  key={key}
                  onPress={() => setSelected(key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`${DAY_NAMES[i]} ${d.getDate()}, ${count} appointments`}
                  style={[styles.day, active && styles.dayActive]}
                >
                  <Text style={[styles.dayName, active && styles.dayNameActive]}>{DAY_NAMES[i]}</Text>
                  <Text style={[styles.dayNum, active && styles.dayNumActive, key === todayKey && !active && styles.dayToday]}>
                    {d.getDate()}
                  </Text>
                  <View style={[styles.dot, count > 0 && (active ? styles.dotOnActive : styles.dotOn)]} />
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={data}
        keyExtractor={a => a.id}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              {mode === 'calendar' ? 'No visits on this day' : 'No appointments found'}
            </Text>
            <Text style={styles.emptyText}>Tap "Add appointment" to book a free slot.</Text>
          </View>
        }
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />

      <Pressable
        onPress={openAdd}
        accessibilityRole="button"
        accessibilityLabel="Add appointment"
        style={({ pressed }) => [styles.fab, cardShadow(colors, isDark, true), pressed && styles.pressed]}
      >
        <PlusIcon color={colors.buttonText} size={20} strokeWidth={2.6} />
        <Text style={styles.fabText}>Add appointment</Text>
      </Pressable>
    </View>
  );
};

const AppointmentCard = memo(({ item, showDate }: { item: Appointment; showDate: boolean }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const tint = getTint(colors, STATUS_TINT[item.status]);
  const d = fromKey(item.date);

  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={[styles.timeBox, { backgroundColor: tint.tile }]}>
        <Text style={[styles.timeText, { color: tint.fg }]}>{formatTime(item.time)}</Text>
        {showDate && (
          <Text style={styles.timeDate}>
            {d.getDate()} {d.toLocaleDateString('en-IN', { month: 'short' })}
          </Text>
        )}
      </View>

      <View style={styles.cardMain}>
        <View style={styles.cardRow}>
          <View style={[styles.avatar, { backgroundColor: tint.bg }]}>
            <Text style={[styles.avatarText, { color: tint.fg }]}>{initialsOf(item.name)}</Text>
          </View>
          <View style={styles.nameBox}>
            <Text style={styles.name} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.sub} numberOfLines={1}>
              {item.doctor} · {item.branch}
            </Text>
          </View>
          <Pressable
            onPress={() => call(item.phone)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Call ${item.name}`}
            style={[styles.callBtn, { backgroundColor: colors.successSoft }]}
          >
            <PhoneIcon color={colors.successText} size={16} />
          </Pressable>
        </View>
        <View style={styles.tags}>
          <View style={[styles.pill, { backgroundColor: tint.bg }]}>
            <Text style={[styles.pillText, { color: tint.fg }]}>{STATUS_LABELS[item.status]}</Text>
          </View>
          <View style={styles.tag}>
            <Text style={styles.tagText}>+91 {item.phone}</Text>
          </View>
          <View style={styles.tag}>
            <Text style={styles.tagText}>{item.id}</Text>
          </View>
        </View>
      </View>
    </View>
  );
});

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    list: { paddingBottom: 110, gap: 12 },
    headerWrap: { gap: 14, paddingTop: 14, paddingBottom: 4 },

    switchWrap: { paddingHorizontal: 16 },
    switch: {
      flexDirection: 'row',
      padding: 4,
      gap: 4,
      borderRadius: 16,
      backgroundColor: c.mutedChip,
    },
    switchItem: { flex: 1, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    switchItemActive: { backgroundColor: c.primary },
    switchText: { fontSize: 14, fontWeight: '800', color: c.textSecondary },
    switchTextActive: { color: c.buttonText },

    week: {
      marginHorizontal: 16,
      borderRadius: 20,
      padding: 14,
      gap: 12,
      backgroundColor: c.card,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
    },
    weekTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    todayBtn: {
      paddingHorizontal: 14,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primarySoft,
    },
    todayText: { fontSize: 13, fontWeight: '800', color: c.primarySoftText },
    weekTitle: { flex: 1, fontSize: 14, fontWeight: '800', color: c.text, textAlign: 'center' },
    arrows: { flexDirection: 'row', gap: 6 },
    arrowBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.mutedChip,
    },
    arrowText: { fontSize: 22, lineHeight: 25, fontWeight: '800', color: c.text },
    days: { flexDirection: 'row', gap: 4 },
    day: {
      flex: 1,
      alignItems: 'center',
      gap: 4,
      paddingVertical: 8,
      borderRadius: 14,
    },
    dayActive: { backgroundColor: c.primary },
    dayName: { fontSize: 11, fontWeight: '700', color: c.textSecondary },
    dayNameActive: { color: c.onPrimaryMuted },
    dayNum: { fontSize: 16, fontWeight: '800', color: c.text },
    dayNumActive: { color: c.buttonText },
    dayToday: { color: c.primary },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'transparent' },
    dotOn: { backgroundColor: c.brandGreen },
    dotOnActive: { backgroundColor: c.buttonText },

    card: {
      marginHorizontal: 16,
      borderRadius: 20,
      padding: 12,
      flexDirection: 'row',
      gap: 12,
      backgroundColor: c.card,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
    },
    timeBox: {
      width: 74,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 10,
      gap: 2,
    },
    timeText: { fontSize: 14, fontWeight: '800', textAlign: 'center' },
    timeDate: { fontSize: 11, color: c.textSecondary },
    cardMain: { flex: 1, gap: 10 },
    cardRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    avatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 13, fontWeight: '800' },
    nameBox: { flex: 1, gap: 1 },
    name: { fontSize: 15, fontWeight: '800', color: c.text },
    sub: { fontSize: 12, color: c.textSecondary },
    callBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
    pillText: { fontSize: 12, fontWeight: '800' },
    tag: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: c.mutedChip },
    tagText: { fontSize: 12, fontWeight: '600', color: c.textSecondary },

    empty: { alignItems: 'center', gap: 6, paddingVertical: 40, paddingHorizontal: 32 },
    emptyTitle: { fontSize: 16, fontWeight: '800', color: c.text },
    emptyText: { fontSize: 13, color: c.textSecondary, textAlign: 'center' },

    fab: {
      position: 'absolute',
      right: 16,
      bottom: Platform.OS === 'ios' ? 32 : 20,
      height: 54,
      borderRadius: 27,
      paddingHorizontal: 20,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: c.primary,
    },
    fabText: { fontSize: 15, fontWeight: '800', color: c.buttonText },
    pressed: { opacity: 0.9, transform: [{ scale: 0.97 }] },
  });

export default memo(AppointmentsScreen);
