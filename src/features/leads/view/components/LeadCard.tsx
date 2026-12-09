import React, { memo, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { EditIcon, PhoneIcon } from '../../../../shared/icons/Icons';
import { cardShadow, getTint } from '../../../../shared/ui/tint';
import { Lead, LEAD_STATUS_LABELS } from '../../model/leads.types';
import { formatLeadDate, initialsOf, isOverdue, STATUS_TINT } from '../../model/leads.utils';
import { ClipboardIcon, TrashIcon } from './leadIcons';

interface Props {
  lead: Lead;
  onEdit: (lead: Lead) => void;
  onDelete: (lead: Lead) => void;
}

const call = (phone: string) => {
  Linking.openURL(`tel:${phone}`).catch(() => undefined);
};

/** One lead: avatar, contact, status, tags, four round action buttons and an expandable details block */
const LeadCard = ({ lead, onEdit, onDelete }: Props) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [open, setOpen] = useState(false);
  const tint = getTint(colors, STATUS_TINT[lead.status]);
  const overdue = isOverdue(lead);

  const rows: [string, string | undefined][] = [
    ['Service request', lead.serviceRequest],
    ['Gender', lead.gender ? lead.gender[0].toUpperCase() + lead.gender.slice(1) : undefined],
    ['Pin code', lead.pincode],
    ['Belongs to', lead.belongsTo === 'branch' ? 'Branch' : 'Franchise'],
    ['Address', lead.address],
    ['Reason', lead.reason],
    ['Created', lead.createdAt ? formatLeadDate(lead.createdAt) : undefined],
    ['Next follow-up', lead.nextFollowUp ? formatLeadDate(lead.nextFollowUp) : undefined],
  ];

  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={styles.top}>
        <View style={[styles.avatar, { backgroundColor: tint.bg }]}>
          <Text style={[styles.avatarText, { color: tint.fg }]}>{initialsOf(lead.name)}</Text>
        </View>
        <View style={styles.main}>
          <Text style={styles.name} numberOfLines={1}>
            {lead.name}
          </Text>
          <Text style={styles.id}>{lead.id}</Text>
        </View>
        <View style={[styles.pill, { backgroundColor: tint.bg }]}>
          <Text style={[styles.pillText, { color: tint.fg }]}>{LEAD_STATUS_LABELS[lead.status]}</Text>
        </View>
      </View>

      <View style={styles.info}>
        <Text style={styles.phone}>+91 {lead.phone}</Text>
        <View style={styles.tags}>
          {lead.source ? <Tag text={lead.source} /> : null}
          {lead.serviceCategory ? <Tag text={lead.serviceCategory} /> : null}
          {lead.branch ? <Tag text={lead.branch} /> : null}
          {lead.telecaller ? <Tag text={lead.telecaller} /> : null}
          {overdue ? (
            <View style={[styles.tag, { backgroundColor: colors.tintOrangeBg }]}>
              <Text style={[styles.tagText, { color: colors.tintOrange }]}>Overdue</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.actions}>
        <Action label={`Call ${lead.name}`} bg={colors.successSoft} onPress={() => call(lead.phone)}>
          <PhoneIcon color={colors.successText} size={18} />
        </Action>
        <Action label={`Edit ${lead.name}`} bg={colors.primarySoft} onPress={() => onEdit(lead)}>
          <EditIcon color={colors.primarySoftText} size={18} />
        </Action>
        <Action label={`Delete ${lead.name}`} bg={colors.errorBackground} onPress={() => onDelete(lead)}>
          <TrashIcon color={colors.error} size={18} />
        </Action>
        <Action label="Show details" bg={colors.tintPurpleBg} onPress={() => setOpen(o => !o)}>
          <ClipboardIcon color={colors.tintPurple} size={18} />
        </Action>
      </View>

      {open ? (
        <View style={styles.details}>
          {rows
            .filter(([, v]) => !!v)
            .map(([k, v]) => (
              <View key={k} style={styles.detailRow}>
                <Text style={styles.detailKey}>{k}</Text>
                <Text style={styles.detailValue}>{v}</Text>
              </View>
            ))}
        </View>
      ) : null}
    </View>
  );
};

const Tag = memo(({ text }: { text: string }) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.tag}>
      <Text style={styles.tagText}>{text}</Text>
    </View>
  );
});

const Action = memo(
  ({ label, bg, onPress, children }: { label: string; bg: string; onPress: () => void; children: React.ReactNode }) => {
    const styles = useThemedStyles(makeStyles);
    return (
      <Pressable
        onPress={onPress}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [styles.action, { backgroundColor: bg }, pressed && styles.pressed]}
      >
        {children}
      </Pressable>
    );
  },
);

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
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
    avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 15, fontWeight: '800' },
    main: { flex: 1 },
    name: { fontSize: 16, fontWeight: '800', color: c.text },
    id: { fontSize: 12, color: c.textSecondary, marginTop: 1 },
    pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
    pillText: { fontSize: 11.5, fontWeight: '800' },
    info: { gap: 8 },
    phone: { fontSize: 14, fontWeight: '600', color: c.text },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: c.mutedChip },
    tagText: { fontSize: 12, fontWeight: '600', color: c.textSecondary },
    actions: { flexDirection: 'row', gap: 10 },
    action: { flex: 1, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    pressed: { opacity: 0.8, transform: [{ scale: 0.96 }] },
    details: {
      gap: 8,
      paddingTop: 10,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    detailRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
    detailKey: { fontSize: 13, color: c.textSecondary },
    detailValue: { flexShrink: 1, fontSize: 13, fontWeight: '600', color: c.text, textAlign: 'right' },
  });

export default memo(LeadCard);
