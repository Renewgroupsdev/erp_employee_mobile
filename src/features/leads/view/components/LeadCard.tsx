import React, { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { BuildingIcon, EditIcon, PhoneIcon, TargetIcon, UserIcon } from '../../../../shared/icons/Icons';
import { cardShadow, getTint } from '../../../../shared/ui/tint';
import { leadTarget } from '../../../callOutcome/model/callOutcome.utils';
import { CallFlow } from '../../../callOutcome/service/callFlow';
import { Lead, LEAD_STATUS_LABELS } from '../../model/leads.types';
import { formatLeadDate, initialsOf, isOverdue, STATUS_TINT } from '../../model/leads.utils';
import { ClipboardIcon, TrashIcon } from './leadIcons';

interface Props {
  lead: Lead;
  onEdit: (lead: Lead) => void;
  onDelete: (lead: Lead) => void;
}

const cap = (s?: string) => (s ? s[0].toUpperCase() + s.slice(1) : undefined);

/**
 * One lead: colored status strip, avatar, name + phone, status pill, a meta row (source, branch,
 * telecaller), a footer with the date and round actions, and an expandable details block.
 */
const LeadCard = ({ lead, onEdit, onDelete }: Props) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [open, setOpen] = useState(false);
  const tint = getTint(colors, STATUS_TINT[lead.status] ?? 'primary');
  const overdue = isOverdue(lead);

  const rows: [string, string | undefined][] = [
    ['Service', lead.serviceCategory || undefined],
    ['Service request', lead.serviceRequest],
    ['Gender', cap(lead.gender)],
    ['Pin code', lead.pincode],
    ['Belongs to', cap(lead.belongsTo)],
    ['Address', lead.address],
    ['Reason', lead.reason],
    ['Next follow-up', lead.nextFollowUp ? formatLeadDate(lead.nextFollowUp) : undefined],
  ];

  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={[styles.strip, { backgroundColor: tint.fg }]} />
      <View style={styles.body}>
        <View style={styles.top}>
          <View style={[styles.avatar, { backgroundColor: tint.bg }]}>
            <Text style={[styles.avatarText, { color: tint.fg }]}>{initialsOf(lead.name)}</Text>
          </View>
          <View style={styles.main}>
            <Text style={styles.name} numberOfLines={1}>
              {lead.name}
            </Text>
            <Text style={styles.phone}>
              +91 {lead.phone}  ·  #{lead.id}
            </Text>
          </View>
          <View style={[styles.pill, { backgroundColor: tint.bg }]}>
            <View style={[styles.dot, { backgroundColor: tint.fg }]} />
            <Text style={[styles.pillText, { color: tint.fg }]}>{LEAD_STATUS_LABELS[lead.status] ?? lead.status}</Text>
          </View>
        </View>

        <View style={styles.meta}>
          {lead.source ? <Meta Icon={TargetIcon} text={lead.source} /> : null}
          {lead.branch ? <Meta Icon={BuildingIcon} text={lead.branch} /> : null}
          {lead.telecaller ? <Meta Icon={UserIcon} text={lead.telecaller} /> : null}
          {overdue ? (
            <View style={[styles.chip, { backgroundColor: colors.tintOrangeBg }]}>
              <Text style={[styles.chipText, { color: colors.tintOrange }]}>Overdue</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.footer}>
          <Text style={styles.date}>{lead.createdAt ? `Added ${formatLeadDate(lead.createdAt)}` : ''}</Text>
          <View style={styles.actions}>
            <Action label={`Call ${lead.name}`} bg={colors.successSoft} onPress={() => CallFlow.start(leadTarget(lead))}>
              <PhoneIcon color={colors.successText} size={16} />
            </Action>
            {lead.canEdit ? (
              <Action label={`Edit ${lead.name}`} bg={colors.primarySoft} onPress={() => onEdit(lead)}>
                <EditIcon color={colors.primarySoftText} size={16} />
              </Action>
            ) : null}
            {lead.canDelete ? (
              <Action label={`Delete ${lead.name}`} bg={colors.errorBackground} onPress={() => onDelete(lead)}>
                <TrashIcon color={colors.error} size={16} />
              </Action>
            ) : null}
            <Action label="Show details" bg={colors.tintPurpleBg} onPress={() => setOpen(o => !o)}>
              <ClipboardIcon color={colors.tintPurple} size={16} />
            </Action>
          </View>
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
    </View>
  );
};

const Meta = memo(({ Icon, text }: { Icon: typeof TargetIcon; text: string }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.chip}>
      <Icon color={colors.textSecondary} size={12} />
      <Text style={styles.chipText} numberOfLines={1}>
        {text}
      </Text>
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
      borderRadius: 18,
      flexDirection: 'row',
      overflow: 'hidden',
      backgroundColor: c.card,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
    },
    strip: { width: 5 },
    body: { flex: 1, padding: 14, gap: 12 },
    top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 16, fontWeight: '800' },
    main: { flex: 1, gap: 2 },
    name: { fontSize: 16, fontWeight: '800', color: c.text },
    phone: { fontSize: 12.5, color: c.textSecondary },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
    },
    dot: { width: 6, height: 6, borderRadius: 3 },
    pillText: { fontSize: 11.5, fontWeight: '800' },
    meta: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      maxWidth: '100%',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: c.mutedChip,
    },
    chipText: { flexShrink: 1, fontSize: 12, fontWeight: '600', color: c.textSecondary },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: 10,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    date: { flex: 1, fontSize: 12, color: c.textSecondary },
    actions: { flexDirection: 'row', gap: 8 },
    action: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    pressed: { opacity: 0.8, transform: [{ scale: 0.94 }] },
    details: { gap: 8, paddingTop: 2 },
    detailRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
    detailKey: { fontSize: 13, color: c.textSecondary },
    detailValue: { flexShrink: 1, fontSize: 13, fontWeight: '600', color: c.text, textAlign: 'right' },
  });

export default memo(LeadCard);
