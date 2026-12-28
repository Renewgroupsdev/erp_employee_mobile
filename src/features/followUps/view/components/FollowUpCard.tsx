import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { CalendarIcon, EditIcon, EyeIcon, PhoneIcon } from '../../../../shared/icons/Icons';
import { cardShadow, getTint } from '../../../../shared/ui/tint';
import { followUpTarget } from '../../../callOutcome/model/callOutcome.utils';
import { CallFlow } from '../../../callOutcome/service/callFlow';
import { formatLeadDate, initialsOf } from '../../../leads/model/leads.utils';
import {
  FOLLOW_UP_STATE_LABELS,
  FOLLOW_UP_TYPE_LABELS,
  FollowUp,
} from '../../model/followUps.types';
import { isOverdueFollowUp, STATE_TINT } from '../../model/followUps.utils';

interface Props {
  item: FollowUp;
  onView: (item: FollowUp) => void;
  onEdit: (item: FollowUp) => void;
}

/**
 * One follow-up: avatar, name + lead id, status, contact, tags, done count, next date,
 * and three buttons (Call, View, Edit). More actions can be added to the button row later.
 */
const FollowUpCard = ({ item, onView, onEdit }: Props) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const tint = getTint(colors, STATE_TINT[item.state]);
  const overdue = isOverdueFollowUp(item);

  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={[styles.accent, { backgroundColor: tint.fg }]} />

      <View style={styles.top}>
        <View style={[styles.avatar, { backgroundColor: tint.bg }]}>
          <Text style={[styles.avatarText, { color: tint.fg }]}>{initialsOf(item.name)}</Text>
        </View>
        <View style={styles.main}>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.sub}>
            {item.leadId} · {FOLLOW_UP_TYPE_LABELS[item.type]}
          </Text>
        </View>
        <View style={[styles.pill, { backgroundColor: tint.bg }]}>
          <Text style={[styles.pillText, { color: tint.fg }]}>{FOLLOW_UP_STATE_LABELS[item.state]}</Text>
        </View>
      </View>

      <View style={styles.phoneRow}>
        <PhoneIcon color={colors.textSecondary} size={14} />
        <Text style={styles.phone}>+91 {item.phone}</Text>
      </View>

      <View style={styles.tags}>
        {item.source ? <Tag text={item.source} /> : null}
        {item.serviceCategory ? <Tag text={item.serviceCategory} /> : null}
        {item.branch ? <Tag text={item.branch} /> : null}
        {item.telecaller !== 'Unassigned' ? <Tag text={item.telecaller} /> : null}
      </View>

      <View style={styles.meta}>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>Follow-ups done</Text>
          <Text style={styles.metaValue}>{item.count}</Text>
        </View>
        <View style={[styles.metaItem, styles.metaRight]}>
          <Text style={styles.metaLabel}>Next follow-up</Text>
          <View style={styles.dateRow}>
            <CalendarIcon color={overdue ? colors.error : colors.textSecondary} size={13} />
            <Text style={[styles.metaValue, overdue && { color: colors.error }]}>
              {item.date ? formatLeadDate(item.date) : 'Not scheduled'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={() => CallFlow.start(followUpTarget(item))}
          accessibilityRole="button"
          accessibilityLabel={`Call ${item.name}`}
          style={({ pressed }) => [styles.btn, { backgroundColor: colors.successSoft }, pressed && styles.pressed]}
        >
          <PhoneIcon color={colors.successText} size={17} />
          <Text style={[styles.btnText, { color: colors.successText }]}>Call</Text>
        </Pressable>
        <Pressable
          onPress={() => onView(item)}
          accessibilityRole="button"
          accessibilityLabel={`View ${item.name}`}
          style={({ pressed }) => [styles.btn, { backgroundColor: colors.primarySoft }, pressed && styles.pressed]}
        >
          <EyeIcon color={colors.primarySoftText} size={17} />
          <Text style={[styles.btnText, { color: colors.primarySoftText }]}>View</Text>
        </Pressable>
        <Pressable
          onPress={() => onEdit(item)}
          accessibilityRole="button"
          accessibilityLabel={`Edit ${item.name}`}
          style={({ pressed }) => [styles.btn, { backgroundColor: colors.tintOrangeBg }, pressed && styles.pressed]}
        >
          <EditIcon color={colors.tintOrange} size={17} />
          <Text style={[styles.btnText, { color: colors.tintOrange }]}>Edit</Text>
        </Pressable>
      </View>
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

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    card: {
      marginHorizontal: 16,
      borderRadius: 20,
      padding: 14,
      paddingLeft: 18,
      gap: 12,
      overflow: 'hidden',
      backgroundColor: c.card,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
    },
    accent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
    top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 15, fontWeight: '800' },
    main: { flex: 1 },
    name: { fontSize: 16, fontWeight: '800', color: c.text },
    sub: { fontSize: 12, color: c.textSecondary, marginTop: 1 },
    pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
    pillText: { fontSize: 11.5, fontWeight: '800' },
    phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    phone: { fontSize: 14, fontWeight: '600', color: c.text },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: c.mutedChip },
    tagText: { fontSize: 12, fontWeight: '600', color: c.textSecondary },
    meta: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 10,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
    },
    metaItem: { gap: 3 },
    metaRight: { alignItems: 'flex-end' },
    metaLabel: { fontSize: 11.5, color: c.textSecondary },
    metaValue: { fontSize: 13.5, fontWeight: '700', color: c.text },
    dateRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    actions: { flexDirection: 'row', gap: 10 },
    btn: {
      flex: 1,
      height: 42,
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 7,
    },
    btnText: { fontSize: 14, fontWeight: '800' },
    pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  });

export default memo(FollowUpCard);
