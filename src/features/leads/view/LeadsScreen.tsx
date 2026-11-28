import React, { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { PhoneIcon } from '../../../shared/icons/Icons';
import { ListHeader, StatCardData } from '../../../shared/ui/list/ListParts';
import { cardShadow, getTint } from '../../../shared/ui/tint';
import { Lead, LEAD_STATUS_LABELS, LeadStatus } from '../model/leads.types';
import { formatLeadDate, initialsOf, STATUS_TINT } from '../model/leads.utils';
import { computeStats, isOverdue, useLeads } from '../model/leadsStore';
import { PlusIcon } from './components/leadIcons';

type Filter = 'all' | LeadStatus;
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'new', label: 'New' },
  { key: 'followUp', label: 'Follow-up' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'converted', label: 'Converted' },
  { key: 'lost', label: 'Lost' },
];

const callLead = (phone: string) => {
  Linking.openURL(`tel:${phone}`).catch(() => undefined);
};

/**
 * Leads: 5 count cards (swipe sideways), search, status chips, and one card per lead.
 * "Add lead" is a floating button. Works the same on iOS and Android.
 */
const LeadsScreen = ({ navigation }: ScreenProps<'Leads'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const leads = useLeads();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const stats = useMemo(() => computeStats(leads), [leads]);

  const data = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter(
      l =>
        (filter === 'all' || l.status === filter) &&
        (!q || l.name.toLowerCase().includes(q) || l.phone.includes(q) || l.id.toLowerCase().includes(q)),
    );
  }, [leads, query, filter]);

  const openAdd = useCallback(() => navigation.navigate('AddLead'), [navigation]);

  const cards: StatCardData[] = [
    { key: 'total', label: 'Total leads', value: `${stats.total}`, hint: 'Visible to you', tint: 'primary' },
    { key: 'today', label: 'Follow-ups today', value: `${stats.followUpsToday}`, hint: 'Due today', tint: 'blue' },
    { key: 'overdue', label: 'Overdue', value: `${stats.overdue}`, hint: 'Missed follow-ups', tint: 'orange' },
    { key: 'never', label: 'Not contacted', value: `${stats.notContacted}`, hint: 'Never called', tint: 'purple' },
    { key: 'rate', label: 'Conversion', value: `${stats.conversionRate}%`, hint: 'Converted leads', tint: 'green' },
  ];

  const renderItem = useCallback(({ item }: { item: Lead }) => <LeadCard lead={item} />, []);

  return (
    <View style={styles.screen}>
      <FlatList
        data={data}
        keyExtractor={l => l.id}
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
            <Text style={styles.emptyTitle}>No leads found</Text>
            <Text style={styles.emptyText}>Try another search or filter, or add a new lead.</Text>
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
        accessibilityLabel="Add lead"
        style={({ pressed }) => [styles.fab, cardShadow(colors, isDark, true), pressed && styles.pressed]}
      >
        <PlusIcon color={colors.buttonText} size={20} strokeWidth={2.6} />
        <Text style={styles.fabText}>Add lead</Text>
      </Pressable>
    </View>
  );
};

const LeadCard = memo(({ lead }: { lead: Lead }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const tint = getTint(colors, STATUS_TINT[lead.status]);
  const overdue = isOverdue(lead);

  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={styles.cardTop}>
        <View style={[styles.avatar, { backgroundColor: tint.bg }]}>
          <Text style={[styles.avatarText, { color: tint.fg }]}>{initialsOf(lead.name)}</Text>
        </View>
        <View style={styles.cardMain}>
          <Text style={styles.name} numberOfLines={1}>
            {lead.name}
          </Text>
          <Text style={styles.phone}>+91 {lead.phone}</Text>
        </View>
        <Pressable
          onPress={() => callLead(lead.phone)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Call ${lead.name}`}
          style={[styles.callBtn, { backgroundColor: colors.successSoft }]}
        >
          <PhoneIcon color={colors.successText} size={18} />
        </Pressable>
      </View>

      <View style={styles.tags}>
        <View style={[styles.pill, { backgroundColor: tint.bg }]}>
          <Text style={[styles.pillText, { color: tint.fg }]}>{LEAD_STATUS_LABELS[lead.status]}</Text>
        </View>
        {overdue && (
          <View style={[styles.pill, { backgroundColor: colors.tintOrangeBg }]}>
            <Text style={[styles.pillText, { color: colors.tintOrange }]}>Overdue</Text>
          </View>
        )}
        <View style={styles.tag}>
          <Text style={styles.tagText}>{lead.source}</Text>
        </View>
        <View style={styles.tag}>
          <Text style={styles.tagText}>{lead.serviceCategory}</Text>
        </View>
      </View>

      <View style={styles.cardBottom}>
        <Text style={styles.meta} numberOfLines={1}>
          {lead.branch} · {lead.telecaller}
        </Text>
        <Text style={styles.meta}>
          {lead.nextFollowUp ? `Follow-up ${formatLeadDate(lead.nextFollowUp)}` : formatLeadDate(lead.createdAt)}
        </Text>
      </View>
    </View>
  );
});

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    list: { paddingBottom: 110, gap: 12 },
    card: {
      marginHorizontal: 16,
      borderRadius: 20,
      padding: 14,
      gap: 12,
      backgroundColor: c.card,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
    },
    cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 16, fontWeight: '800' },
    cardMain: { flex: 1, gap: 2 },
    name: { fontSize: 16, fontWeight: '800', color: c.text },
    phone: { fontSize: 13, color: c.textSecondary },
    callBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
    pillText: { fontSize: 12, fontWeight: '800' },
    tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: c.mutedChip },
    tagText: { fontSize: 12, fontWeight: '600', color: c.textSecondary },
    cardBottom: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
    meta: { flexShrink: 1, fontSize: 12, color: c.textSecondary },

    empty: { alignItems: 'center', gap: 6, paddingVertical: 48, paddingHorizontal: 32 },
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

export default memo(LeadsScreen);
