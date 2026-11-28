import React, { ComponentType, memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { ThemeColors } from '../../core/theme/colors';
import { useAppThemeContext } from '../../core/theme/useAppTheme';
import useThemedStyles from '../../core/theme/useThemedStyles';
import { IconProps } from '../icons/Icons';
import { cardShadow, getTint, Tint } from './tint';

interface Props {
  label: string;
  value: string;
  caption?: string;
  Icon: ComponentType<IconProps>;
  onPress?: () => void;
  /**
   * true = simple flat card: soft tinted background, thin border, no gradient, no shadow.
   * false (default) = brand gradient with white text and a shadow.
   */
  flat?: boolean;
  /** Accent color of the flat card (default 'primary') */
  tint?: Tint;
}

/**
 * Highlight card for the one most important number of a section.
 *  - default: brand gradient (theme primary -> teal), white text, shadow
 *  - flat:    simple tinted card, theme text colors, no shadow (sits quietly inside another card)
 */
const HeroStatCard = ({ label, value, caption, Icon, onPress, flat = false, tint = 'primary' }: Props) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const t = getTint(colors, tint);

  const body = flat ? (
    <View style={[styles.inner, styles.flatInner, { backgroundColor: t.tile, borderColor: t.bg }]}>
      <View style={styles.watermark} pointerEvents="none">
        <Icon color={t.fg} size={84} strokeWidth={1.5} />
      </View>

      <View style={styles.labelRow}>
        <View style={[styles.flatBadge, { backgroundColor: t.fg }]}>
          <Icon color="#FFFFFF" size={13} strokeWidth={2.4} />
        </View>
        <Text style={[styles.label, { color: t.fg }]} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text style={[styles.value, styles.flatValue]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {caption ? (
        <Text style={[styles.caption, styles.flatCaption]} numberOfLines={2}>
          {caption}
        </Text>
      ) : null}
    </View>
  ) : (
    <View style={styles.inner}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
        <Defs>
          <LinearGradient id="heroStat" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.primary} />
            <Stop offset="1" stopColor={colors.brandTeal} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#heroStat)" />
      </Svg>

      <View style={styles.watermark} pointerEvents="none">
        <Icon color="#FFFFFF" size={84} strokeWidth={1.5} />
      </View>

      <View style={styles.labelRow}>
        <Icon color="#FFFFFF" size={14} strokeWidth={2.2} />
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {caption ? (
        <Text style={styles.caption} numberOfLines={2}>
          {caption}
        </Text>
      ) : null}
    </View>
  );

  // Flat = no shadow at all (also no Android elevation)
  const outer = [styles.outer, !flat && cardShadow(colors, isDark, true)];
  const a11y = `${label}: ${value}${caption ? `, ${caption}` : ''}`;

  return onPress ? (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => [...outer, pressed && styles.pressed]}
    >
      {body}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={a11y} style={outer}>
      {body}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    outer: { width: '100%', borderRadius: 18 },
    pressed: { opacity: 0.94, transform: [{ scale: 0.99 }] },
    inner: { overflow: 'hidden', borderRadius: 18, padding: 16, gap: 4 },
    flatInner: { borderWidth: 1, paddingVertical: 14 },
    watermark: { position: 'absolute', right: -14, bottom: -16, opacity: 0.14 },
    labelRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
    flatBadge: { width: 22, height: 22, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
    label: {
      flex: 1,
      fontSize: 10.5,
      fontWeight: '800',
      letterSpacing: 0.7,
      color: 'rgba(255,255,255,0.9)',
      textTransform: 'uppercase',
    },
    value: { fontSize: 30, lineHeight: 36, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.8 },
    flatValue: { fontSize: 28, lineHeight: 34, color: c.text },
    caption: { fontSize: 12, color: 'rgba(255,255,255,0.88)' },
    flatCaption: { color: c.textSecondary },
  });

export default memo(HeroStatCard);
