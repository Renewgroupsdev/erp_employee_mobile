import React, { ComponentType, memo, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../core/theme/colors';
import { useAppThemeContext } from '../../core/theme/useAppTheme';
import useThemedStyles from '../../core/theme/useThemedStyles';
import { IconProps } from '../icons/Icons';
import { getTint, Tint } from './tint';

interface Props {
  /** Shown UPPERCASE next to the small icon */
  label: string;
  value: string;
  caption?: string;
  Icon: ComponentType<IconProps>;
  tint: Tint;
  /** Extra content under the value (a progress bar, a split bar...) */
  children?: ReactNode;
  /** Set = tappable */
  onPress?: () => void;
  accessibilityLabel?: string;
}

/**
 * Reusable tile for a metric inside a section card: small icon + UPPERCASE label,
 * big value, caption, optional extra content. Two per row (wrapping row, gap 10).
 */
const MetricTile = ({
  label,
  value,
  caption,
  Icon,
  tint,
  children,
  onPress,
  accessibilityLabel,
}: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const t = getTint(colors, tint);

  const body = (
    <>
      <View style={styles.top}>
        <View style={[styles.icon, { backgroundColor: t.fg }]}>
          <Icon color="#FFFFFF" size={13} strokeWidth={2.4} />
        </View>
        <Text style={[styles.label, { color: t.fg }]} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {children}
      {caption ? (
        <Text style={styles.caption} numberOfLines={2}>
          {caption}
        </Text>
      ) : null}
    </>
  );

  const tileStyle = [styles.tile, { backgroundColor: t.tile, borderColor: t.bg }];
  const a11y = accessibilityLabel ?? `${label}: ${value}${caption ? `, ${caption}` : ''}`;

  return onPress ? (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => [...tileStyle, pressed && styles.pressed]}
    >
      {body}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={a11y} style={tileStyle}>
      {body}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    tile: {
      flexBasis: '47%',
      flexGrow: 1,
      gap: 5,
      padding: 12,
      borderRadius: 14,
      borderWidth: 1,
    },
    pressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
    top: { flexDirection: 'row', alignItems: 'center', gap: 7 },
    icon: { width: 22, height: 22, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
    label: { flex: 1, fontSize: 10, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase' },
    value: { fontSize: 24, fontWeight: '800', color: c.text, letterSpacing: -0.5 },
    caption: { fontSize: 11, color: c.textSecondary, lineHeight: 14 },
  });

export default memo(MetricTile);
