import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { BoxIcon, EditIcon, EyeIcon } from '../../../../shared/icons/Icons';
import { TrashIcon } from '../../../leads/view/components/leadIcons';
import { cardShadow, getTint } from '../../../../shared/ui/tint';
import { rupees, Treatment } from '../../model/treatments.types';

interface Props {
  item: Treatment;
  onView: (t: Treatment) => void;
  onEdit: (t: Treatment) => void;
  onDelete: (t: Treatment) => void;
}

const initialsOf = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map(p => p[0]?.toUpperCase() ?? '').join('') || '?';

/** One treatment: initials badge, name, category, price, sittings, status and view / edit / delete buttons */
const TreatmentCard = ({ item, onView, onEdit, onDelete }: Props) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const active = item.status === 'active';
  const status = getTint(colors, active ? 'green' : 'orange');
  const accent = getTint(colors, 'primary');

  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={[styles.strip, { backgroundColor: status.fg }]} />
      <View style={styles.body}>
        <View style={styles.top}>
          <View style={[styles.avatar, { backgroundColor: accent.bg }]}>
            <Text style={[styles.avatarText, { color: accent.fg }]}>{initialsOf(item.name)}</Text>
          </View>
          <View style={styles.main}>
            <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
            <Text style={styles.desc} numberOfLines={1}>{item.description || 'No description added'}</Text>
          </View>
          <View style={[styles.pill, { backgroundColor: status.bg }]}>
            <View style={[styles.dot, { backgroundColor: status.fg }]} />
            <Text style={[styles.pillText, { color: status.fg }]}>{active ? 'Active' : 'Inactive'}</Text>
          </View>
        </View>

        <View style={styles.facts}>
          <View style={styles.fact}>
            <Text style={styles.factLabel}>Category</Text>
            <Text style={styles.factValue} numberOfLines={1}>{item.category || '-'}</Text>
          </View>
          <View style={styles.fact}>
            <Text style={styles.factLabel}>Price (incl. GST)</Text>
            <Text style={styles.factValue}>{rupees(item.totalPrice)}</Text>
          </View>
          <View style={styles.fact}>
            <Text style={styles.factLabel}>Sittings</Text>
            <Text style={styles.factValue}>{item.maxSittings} {item.maxSittings === 1 ? 'sitting' : 'sittings'}</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <View style={styles.materials}>
            <BoxIcon color={colors.textSecondary} size={14} />
            <Text style={styles.materialsText}>
              {item.materialsCount} {item.materialsCount === 1 ? 'material' : 'materials'}
            </Text>
          </View>
          <View style={styles.actions}>
            {item.canView ? (
              <Action label={`View ${item.name}`} bg={colors.primarySoft} onPress={() => onView(item)}>
                <EyeIcon color={colors.primarySoftText} size={16} />
              </Action>
            ) : null}
            {item.canEdit ? (
              <Action label={`Edit ${item.name}`} bg={colors.tintPurpleBg} onPress={() => onEdit(item)}>
                <EditIcon color={colors.tintPurple} size={16} />
              </Action>
            ) : null}
            {item.canDelete ? (
              <Action label={`Delete ${item.name}`} bg={colors.errorBackground} onPress={() => onDelete(item)}>
                <TrashIcon color={colors.error} size={16} />
              </Action>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
};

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
    avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 15, fontWeight: '800' },
    main: { flex: 1, gap: 2 },
    name: { fontSize: 16, fontWeight: '800', color: c.text },
    desc: { fontSize: 12.5, color: c.textSecondary },
    pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
    dot: { width: 6, height: 6, borderRadius: 3 },
    pillText: { fontSize: 11.5, fontWeight: '800' },
    facts: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 14, backgroundColor: c.subtleBackground },
    fact: { flex: 1, gap: 2 },
    factLabel: { fontSize: 10, fontWeight: '700', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: 0.3 },
    factValue: { fontSize: 13, fontWeight: '800', color: c.text },
    footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    materials: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
    materialsText: { fontSize: 12, color: c.textSecondary, fontWeight: '600' },
    actions: { flexDirection: 'row', gap: 8 },
    action: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    pressed: { opacity: 0.8, transform: [{ scale: 0.94 }] },
  });

export default memo(TreatmentCard);
