import React, { ComponentType, memo } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { EditIcon, IconProps, MailIcon, PhoneIcon, ReceiptIcon } from '../../../../shared/icons/Icons';
import { cardShadow, getTint, Tint } from '../../../../shared/ui/tint';
import { TrashIcon } from '../../../leads/view/components/leadIcons';
import { Vendor } from '../../model/vendors.types';

const ACCENTS: Tint[] = ['blue', 'green', 'purple', 'orange', 'pink', 'primary'];

interface Props {
  item: Vendor;
  index: number;
  onEdit: (v: Vendor) => void;
  onDelete: (v: Vendor) => void;
}

/** One contact line: coloured icon badge, small label, value. Phone and e-mail open the dialer / mail app. */
const InfoRow = ({ Icon, label, value, tint, onPress }: { Icon: ComponentType<IconProps>; label: string; value: string; tint: Tint; onPress?: () => void }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const t = getTint(colors, tint);
  return (
    <Pressable onPress={onPress} disabled={!onPress || !value} accessibilityRole={onPress ? 'link' : undefined} style={styles.info}>
      <View style={[styles.infoIcon, { backgroundColor: t.bg }]}>
        <Icon color={t.fg} size={15} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={[styles.infoValue, onPress && !!value && { color: t.fg }]} numberOfLines={1}>{value || '-'}</Text>
      </View>
    </Pressable>
  );
};

/** Vendor: tinted banner with a big initial badge, contact rows with icons, and labelled Edit / Delete buttons. */
const VendorCard = ({ item, index, onEdit, onDelete }: Props) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const accent = getTint(colors, ACCENTS[index % ACCENTS.length]);
  const active = item.status === 'active';
  const status = getTint(colors, active ? 'green' : 'orange');

  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={[styles.banner, { backgroundColor: accent.tile }]}>
        <View style={[styles.blob, styles.blobBig, { backgroundColor: accent.bg }]} />
        <View style={[styles.blob, styles.blobSmall, { backgroundColor: accent.bg }]} />
        <View style={[styles.avatar, { backgroundColor: accent.fg }]}>
          <Text style={styles.avatarText}>{item.name.trim().charAt(0).toUpperCase() || '?'}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
          <View style={[styles.codeChip, { backgroundColor: colors.surface }]}>
            <Text style={[styles.codeText, { color: accent.fg }]}>{item.code}</Text>
          </View>
        </View>
        <View style={[styles.pill, { backgroundColor: status.bg }]}>
          <View style={[styles.dot, { backgroundColor: status.fg }]} />
          <Text style={[styles.pillText, { color: status.fg }]}>{active ? 'Active' : 'Inactive'}</Text>
        </View>
      </View>

      <View style={styles.infoBox}>
        <InfoRow Icon={PhoneIcon} label="Phone" value={item.phone} tint="green" onPress={() => Linking.openURL(`tel:${item.phone}`)} />
        <InfoRow Icon={MailIcon} label="Email" value={item.email} tint="blue" onPress={() => Linking.openURL(`mailto:${item.email}`)} />
        <InfoRow Icon={ReceiptIcon} label="GST no" value={item.gst} tint="purple" />
      </View>

      {item.canEdit || item.canDelete ? (
        <View style={styles.actions}>
          {item.canEdit ? (
            <Pressable onPress={() => onEdit(item)} accessibilityRole="button" accessibilityLabel={`Edit ${item.name}`} style={({ pressed }) => [styles.btn, { backgroundColor: colors.primarySoft }, pressed && styles.pressed]}>
              <EditIcon color={colors.primarySoftText} size={16} />
              <Text style={[styles.btnText, { color: colors.primarySoftText }]}>Edit</Text>
            </Pressable>
          ) : null}
          {item.canDelete ? (
            <Pressable onPress={() => onDelete(item)} accessibilityRole="button" accessibilityLabel={`Delete ${item.name}`} style={({ pressed }) => [styles.btn, { backgroundColor: colors.errorBackground }, pressed && styles.pressed]}>
              <TrashIcon color={colors.error} size={16} />
              <Text style={[styles.btnText, { color: colors.error }]}>Delete</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
    card: { marginHorizontal: 16, borderRadius: 24, overflow: 'hidden', backgroundColor: c.surface },
    banner: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, overflow: 'hidden' },
    blob: { position: 'absolute', borderRadius: 999, opacity: 0.55 },
    blobBig: { width: 120, height: 120, right: -30, top: -50 },
    blobSmall: { width: 60, height: 60, right: 60, bottom: -30 },
    avatar: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: c.surface },
    avatarText: { fontSize: 22, fontWeight: '800', color: c.onPrimary },
    name: { fontSize: 16.5, fontWeight: '800', color: c.text },
    codeChip: { alignSelf: 'flex-start', marginTop: 4, paddingHorizontal: 9, height: 20, borderRadius: 10, justifyContent: 'center' },
    codeText: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 },
    pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 26, borderRadius: 13 },
    dot: { width: 6, height: 6, borderRadius: 3 },
    pillText: { fontSize: 11, fontWeight: '800' },
    infoBox: { paddingHorizontal: 14, paddingTop: 12, gap: 10 },
    info: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    infoIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    infoLabel: { fontSize: 10, fontWeight: '700', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: 0.4 },
    infoValue: { fontSize: 13.5, fontWeight: '700', color: c.text, marginTop: 1 },
    actions: { flexDirection: 'row', gap: 10, padding: 14 },
    btn: { flex: 1, height: 40, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
    btnText: { fontSize: 13, fontWeight: '800' },
  });

export default memo(VendorCard);
