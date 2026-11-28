import React, { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { PhoneIcon } from '../../../shared/icons/Icons';
import { ListHeader, StatCardData } from '../../../shared/ui/list/ListParts';
import { cardShadow, getTint } from '../../../shared/ui/tint';
import { formatLeadDate, initialsOf } from '../../leads/model/leads.utils';
import {
  FOLLOW_UP_TYPE_LABELS,
  FollowUp,
  isDueToday,
  isOverdueFollowUp,
  markCompleted,
  STATE_TINT,
  useFollowUps,
} from '../model/followUps';

type Filter = 'all' | 'today' | 'overdue' | 'upcoming' | 'completed' | 'appointment';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'today', label: 'Due today' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'appointment', label: 'Appointment' },
];

const matches = (f: FollowUp, filter: Filter) => {
  switch (filter) {
    case 'today':
      return isDueToday(f);
    case 'overdue':
      return isOverdueFollowUp(f);
    case 'upcoming':
      return f.state === 'pending' && !isDueToday(f) && !isOverdueFollowUp(f);
    case 'completed':
      return f.state === 'completed';
    case 'appointment':
      return f.state === 'appointment';
    default:
      return true;
  }
};

const call = (phone: string) => {
  Linking.openURL(`tel:${phone}`).catch(() => undefined);
};

/**
 * Follow-ups: same look as Leads (shared list parts). Count cards, search, filter chips,
 * and one card per follow-up with Call and "Mark done". No export.
 */
const FollowUpsScreen = () => {
  const styles = useThemedStyles(makeStyles);
  const items = useFollowUps();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const cards: StatCardData[] = useMemo(
    () => [
      { key: 'leads', label: 'Total leads', value: `${new Set(items.map(i => i.leadId)).size}`, hint: 'In your queue', tint: 'primary' },
      { key: 'all', label: 'Total follow-ups', value: `${items.length}`, hint: 'Across all telecallers', tint: 'blue' },
      { key: 'today', label: 'Due today', value: `${items.filter(i => isDueToday(i)).length}`, hint: 'Needs attention', tint: 'orange' },
      { key: 'done', label: 'Completed', value: `${items.filter(i => i.state === 'completed').length}`, hint: 'Converted to customers', tint: 'green' },
      { key: 'appt', label: 'Appointment', value: `${items.filter(i => i.state === 'appointment').length}`, hint: 'Appointments booked', tint: 'purple' },
    ],
    [items],
  );

  const data = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      f =>
        matches(f, filter) &&
        (!q || f.name.toLowerCase().includes(q) || f.phone.includes(q) || f.leadId.toLowerCase().includes(q)),
    );
  }, [items, query, filter]);

  const renderItem = useCallback(({ item }: { item: FollowUp }) => <FollowUpCard item={item} />, []);

  return (
    <View style={styles.screen}>
      <FlatList
        data={data}
        keyExtractor={f => f.id}
        renderItem={renderItem}
        ListHeaderComponent={
          <ListHeader
            cards={cards}
            query={query}
            onQuery={setQuery}
            searchPlaceholder="Search name, phone or lead ID"
            filters={FILTERS}
            filter={filter}
            onFilter={setFilter}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No follow-ups here</Text>
            <Text style={styles.emptyText}>Nothing matches this search or filter.</Text>
          </View>
        }
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const STATE_LABEL = { pending: 'Pending', completed: 'Completed', appointment: 'Appointment' } as const;

const FollowUpCard = memo(({ item }: { item: FollowUp }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const tint = getTint(colors, STATE_TINT[item.state]);
  const overdue = isOverdueFollowUp(item);

  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={styles.top}>
        <View style={[styles.avatar, { backgroundColor: tint.bg }]}>
          <Text style={[styles.avatarText, { color: tint.fg }]}>{initialsOf(item.name)}</Text>
        </View>
        <View style={styles.main}>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.sub}>
            {item.leadId} · +91 {item.phone}
          </Text>
        </View>
        <Pressable
          onPress={() => call(item.phone)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Call ${item.name}`}
          style={[styles.callBtn, { backgroundColor: colors.successSoft }]}
        >
          <PhoneIcon color={colors.successText} size={18} />
        </Pressable>
      </View>

      <View style={styles.tags}>
        <View style={[styles.pill, { backgroundColor: tint.bg }]}>
          <Text style={[styles.pillText, { color: tint.fg }]}>{STATE_LABEL[item.state]}</Text>
        </View>
        {overdue && (
          <View style={[styles.pill, { backgroundColor: colors.tintPinkBg }]}>
            <Text style={[styles.pillText, { color: colors.tintPink }]}>Overdue</Text>
          </View>
        )}
        <View style={styles.tag}>
          <Text style={styles.tagText}>{FOLLOW_UP_TYPE_LABELS[item.type]}</Text>
        </View>
        <View style={styles.tag}>
          <Text style={styles.tagText}>{item.source}</Text>
        </View>
        <View style={styles.tag}>
          <Text style={styles.tagText}>{item.serviceCategory}</Text>
        </View>
      </View>

      <View style={styles.bottom}>
        <View style={styles.assignee}>
          <View style={styles.assigneeDot}>
            <Text style={styles.assigneeText}>{initialsOf(item.telecaller)}</Text>
          </View>
          <View style={styles.assigneeInfo}>
            <Text style={styles.meta} numberOfLines={1}>
              {item.telecaller}
            </Text>
            <Text style={styles.meta}>
              {item.count} follow-up{item.count === 1 ? '' : 's'} · {item.date ? formatLeadDate(item.date) : 'Not scheduled'}
            </Text>
          </View>
        </View>
        {item.state === 'pending' && (
          <Pressable
            onPress={() => markCompleted(item.id)}
            accessibilityRole="button"
            accessibilityLabel={`Mark ${item.name} follow-up done`}
            style={({ pressed }) => [styles.doneBtn, pressed && styles.pressed]}
          >
            <Text style={styles.doneText}>Mark done</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
});

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    list: { paddingBottom: 32, gap: 12 },
    card: {
      marginHorizontal: 16,
      borderRadius: 20,
      padding: 14,
      gap: 12,
      backgroundColor: c.card,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
    },
    top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 16, fontWeight: '800' },
    main: { flex: 1, gap: 2 },
    name: { fontSize: 16, fontWeight: '800', color: c.text },
    sub: { fontSize: 13, color: c.textSecondary },
    callBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
    pillText: { fontSize: 12, fontWeight: '800' },
    tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: c.mutedChip },
    tagText: { fontSize: 12, fontWeight: '600', color: c.textSecondary },
    bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    assignee: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
    assigneeDot: {
      width: 30,
      height: 30,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primarySoft,
    },
    assigneeText: { fontSize: 11, fontWeight: '800', color: c.primarySoftText },
    assigneeInfo: { flex: 1 },
    meta: { fontSize: 12, color: c.textSecondary },
    doneBtn: {
      paddingHorizontal: 14,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primary,
    },
    doneText: { fontSize: 13, fontWeight: '800', color: c.buttonText },
    pressed: { opacity: 0.9, transform: [{ scale: 0.97 }] },
    empty: { alignItems: 'center', gap: 6, paddingVertical: 48, paddingHorizontal: 32 },
    emptyTitle: { fontSize: 16, fontWeight: '800', color: c.text },
    emptyText: { fontSize: 13, color: c.textSecondary, textAlign: 'center' },
  });

export default memo(FollowUpsScreen);
