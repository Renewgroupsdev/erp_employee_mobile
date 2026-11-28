import React, { ComponentType, memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../core/theme/colors';
import { useAppThemeContext } from '../../core/theme/useAppTheme';
import useThemedStyles from '../../core/theme/useThemedStyles';
import { IconProps } from '../icons/Icons';
import { getTint, Tint } from './tint';

export interface StatCardProps {
  label: string;
  value: string;
  caption: string;
  Icon: ComponentType<IconProps>;
  tint: Tint;
}

/**
 * Reusable stat card: solid square icon badge on the left, label, value and a short caption
 * on the right, on a pastel tint. Put two per row in a wrapping row (gap 10).
 */
const StatCard = ({ label, value, caption, Icon, tint }: StatCardProps) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const t = getTint(colors, tint);

  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}, ${caption}`}
      style={[styles.card, { backgroundColor: t.tile, borderColor: t.bg }]}
    >
      <View style={[styles.badge, { backgroundColor: t.fg, shadowColor: t.fg }]}>
        <Icon color="#FFFFFF" size={18} strokeWidth={2.2} />
      </View>
      <View style={styles.text}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
        <Text style={[styles.caption, { color: t.fg }]} numberOfLines={1}>
          {caption}
        </Text>
      </View>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: {
      flexBasis: '47%',
      flexGrow: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 10,
      paddingHorizontal: 10,
      borderRadius: 14,
      borderWidth: 1,
    },
    badge: {
      width: 36,
      height: 36,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      shadowOpacity: 0.25,
      shadowRadius: 5,
      shadowOffset: { width: 0, height: 2 },
      elevation: 2,
    },
    text: { flex: 1, minWidth: 0 },
    label: { fontSize: 11, fontWeight: '600', color: c.textSecondary },
    value: { fontSize: 16, fontWeight: '800', color: c.text, letterSpacing: -0.3 },
    caption: { fontSize: 10.5, fontWeight: '700', marginTop: 1 },
  });

export default memo(StatCard);
