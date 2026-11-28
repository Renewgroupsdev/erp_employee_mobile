import React, { ComponentType, memo, useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import {
  AttendanceIcon,
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  IconProps,
  PhoneIcon,
  ReceiptIcon,
  TargetIcon,
  UsersIcon,
  WalletIcon,
} from '../../../../shared/icons/Icons';
import { cardShadow, getTint } from '../../../branchManager/view/components/styleUtils';
import { TelecallerMetric, TelecallerMetricKey } from '../../model/telecaller.types';

const METRIC_ICONS: Record<TelecallerMetricKey, ComponentType<IconProps>> = {
  callsToday: PhoneIcon,
  followUps: ClockIcon,
  appointments: CalendarIcon,
  conversion: TargetIcon,
  assignedLeads: UsersIcon,
  taskCompletion: CheckIcon,
  daysPresent: AttendanceIcon,
  leaveLeft: CalendarIcon,
  lastPayslip: WalletIcon,
  totalIncome: WalletIcon,
  totalExpense: ReceiptIcon,
  profitMargin: TargetIcon,
  toCollect: ClockIcon,
};

interface Props {
  metric: TelecallerMetric;
  onPress: (metric: TelecallerMetric) => void;
  /** Tiles per row (default 3) */
  columns?: 2 | 3;
}

/**
 * Small tile: colored icon badge, count, label, short caption.
 * Colors come from the theme (light + dark).
 */
const MetricCard = ({ metric, onPress, columns = 3 }: Props) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const tint = getTint(colors, metric.tint);
  const Icon = METRIC_ICONS[metric.key];
  const handlePress = useCallback(() => onPress(metric), [onPress, metric]);

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`${metric.label}: ${metric.value}, ${metric.caption}`}
      style={({ pressed }) => [
        styles.tile,
        columns === 2 && styles.tileTwoUp,
        cardShadow(colors, isDark, false),
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.inner}>
        <View style={[styles.blob, { backgroundColor: tint.tile }]} pointerEvents="none" />

        <View style={[styles.badge, { backgroundColor: tint.fg, shadowColor: tint.fg }]}>
          <Icon color={colors.card} size={17} strokeWidth={2.2} />
        </View>

        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
          {metric.value}
        </Text>
        <Text style={styles.label} numberOfLines={1} adjustsFontSizeToFit>
          {metric.label}
        </Text>
        <Text style={[styles.caption, { color: tint.fg }]} numberOfLines={1} adjustsFontSizeToFit>
          {metric.caption}
        </Text>

        <View style={[styles.accentTrack, { backgroundColor: tint.tile }]}>
          <View style={[styles.accentFill, { backgroundColor: tint.fg }]} />
        </View>
      </View>
    </Pressable>
  );
};

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    tile: {
      // 3 per row (the gap is set on the grid)
      flexBasis: '30%',
      flexGrow: 1,
      borderRadius: 18,
      backgroundColor: c.card,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
    },
    tileTwoUp: { flexBasis: '47%' },
    pressed: { opacity: 0.9, transform: [{ scale: 0.96 }] },
    inner: {
      overflow: 'hidden',
      borderRadius: 18,
      paddingTop: 12,
      paddingBottom: 14,
      paddingHorizontal: 10,
    },
    blob: { position: 'absolute', top: -26, right: -26, width: 70, height: 70, borderRadius: 35 },
    badge: {
      width: 32,
      height: 32,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8,
      shadowOpacity: isDark ? 0 : 0.3,
      shadowRadius: 5,
      shadowOffset: { width: 0, height: 2 },
      elevation: isDark ? 0 : 2,
    },
    value: { fontSize: 20, fontWeight: '800', color: c.text, letterSpacing: -0.4 },
    label: { fontSize: 11.5, fontWeight: '600', color: c.textSecondary, marginTop: 1 },
    caption: { fontSize: 10.5, fontWeight: '700', marginTop: 3 },
    accentTrack: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3 },
    accentFill: { width: '38%', height: 3, borderTopRightRadius: 3, borderBottomRightRadius: 3 },
  });

export default memo(MetricCard);
