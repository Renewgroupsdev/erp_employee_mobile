import React, { ComponentType, memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../core/theme/colors';
import { useAppThemeContext } from '../../core/theme/useAppTheme';
import useThemedStyles from '../../core/theme/useThemedStyles';
import { IconProps } from '../icons/Icons';
import { cardShadow, getTint, Tint } from './tint';

export interface KpiCardProps {
  title: string;
  value: string;
  caption: string;
  Icon: ComponentType<IconProps>;
  tint: Tint;
  /** Small rounded label in the top-right corner (e.g. "3%") */
  chip?: string | null;
  /** 2 per row on phones, 3 per row on wide screens (see useGridColumns) */
  columns: 2 | 3;
  /** Set = the card is tappable */
  onPress?: () => void;
  accessibilityLabel: string;
}

/**
 * Reusable KPI card (compact): pastel tint, thin accent bar on top, round icon badge,
 * UPPERCASE title, value, short caption and a faint icon watermark.
 * Phones: badge on top, text below (2 per row). Wide screens: badge left, text right (3 per row).
 * Put several in a wrapping row (flexDirection 'row', flexWrap 'wrap', gap 12).
 */
const KpiCard = ({
  title,
  value,
  caption,
  Icon,
  tint,
  chip,
  columns,
  onPress,
  accessibilityLabel,
}: KpiCardProps) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const t = getTint(colors, tint);
  const wide = columns === 3;

  const body = (
    <View style={[styles.inner, { backgroundColor: t.tile, borderColor: t.bg }]}>
      <View style={[styles.accent, { backgroundColor: t.fg }]} />

      <View style={styles.watermark} pointerEvents="none">
        <Icon color={t.fg} size={60} strokeWidth={1.6} />
      </View>

      <View style={[styles.content, wide && styles.contentWide]}>
        <View style={styles.badgeRow}>
          <View style={[styles.ring, { backgroundColor: t.bg }]}>
            <View style={[styles.badge, { backgroundColor: t.fg, shadowColor: t.fg }]}>
              <Icon color="#FFFFFF" size={16} strokeWidth={2.2} />
            </View>
          </View>
          {chip && !wide ? (
            <View style={[styles.chip, { borderColor: t.bg }]}>
              <Text style={[styles.chipText, { color: t.fg }]}>{chip}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.text}>
          <Text style={[styles.title, { color: t.fg }]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
            {value}
          </Text>
          <Text style={styles.caption} numberOfLines={2}>
            {caption}
          </Text>
        </View>

        {chip && wide ? (
          <View style={[styles.chip, styles.chipWide, { borderColor: t.bg }]}>
            <Text style={[styles.chipText, { color: t.fg }]}>{chip}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );

  const outer = [
    styles.tile,
    wide ? styles.tileThree : styles.tileTwo,
    cardShadow(colors, isDark, false),
  ];

  return onPress ? (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint="Shows details"
      style={({ pressed }) => [...outer, pressed && styles.pressed]}
    >
      {body}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={accessibilityLabel} style={outer}>
      {body}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    tile: { flexGrow: 1, borderRadius: 16, backgroundColor: c.card },
    tileTwo: { flexBasis: '47%' },
    tileThree: { flexBasis: '30%' },
    pressed: { opacity: 0.92, transform: [{ scale: 0.98 }] },
    inner: {
      overflow: 'hidden',
      borderRadius: 16,
      borderWidth: 1,
      minHeight: 100,
    },
    accent: { position: 'absolute', top: 0, left: 0, right: 0, height: 2.5 },
    watermark: { position: 'absolute', right: -8, bottom: -10, opacity: 0.08 },
    content: { paddingTop: 11, paddingBottom: 9, paddingHorizontal: 10, gap: 6 },
    contentWide: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    badgeRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
    ring: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badge: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      shadowOpacity: 0.28,
      shadowRadius: 5,
      shadowOffset: { width: 0, height: 2 },
      elevation: 2,
    },
    chip: {
      paddingHorizontal: 7,
      paddingVertical: 1.5,
      borderRadius: 999,
      borderWidth: 1,
      backgroundColor: c.card,
    },
    chipWide: { alignSelf: 'flex-start' },
    chipText: { fontSize: 10.5, fontWeight: '800' },
    text: { flexShrink: 1, gap: 1 },
    title: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase' },
    value: { fontSize: 19, fontWeight: '800', color: c.text, letterSpacing: -0.4 },
    caption: { fontSize: 10.5, color: c.textSecondary, lineHeight: 13 },
  });

export default memo(KpiCard);
