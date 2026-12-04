import React, { ComponentType, memo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../core/theme/colors';
import { useAppThemeContext } from '../../core/theme/useAppTheme';
import useThemedStyles from '../../core/theme/useThemedStyles';
import { IconProps } from '../icons/Icons';
import { cardShadow, getTint, Tint } from './tint';

export interface StatCardItem {
  key: string;
  /** Short caps title, e.g. "TOTAL LEADS" */
  label: string;
  value: string;
  hint: string;
  tint: Tint;
  Icon: ComponentType<IconProps>;
}

/**
 * Row of count cards you swipe sideways: coloured top bar, icon badge, big number, hint.
 * Shared by Lead Management and Follow-Ups.
 */
const StatCardsRow = ({ cards }: { cards: readonly StatCardItem[] }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {cards.map(({ key, label, value, hint, tint, Icon }) => {
        const t = getTint(colors, tint);
        return (
          <View key={key} style={[styles.card, { backgroundColor: t.tile }, cardShadow(colors, isDark, false)]}>
            <View style={[styles.bar, { backgroundColor: t.fg }]} />
            <View style={styles.head}>
              <View style={[styles.badge, { backgroundColor: t.fg }]}>
                <Icon color={colors.buttonText} size={15} />
              </View>
              <Text style={[styles.label, { color: t.fg }]} numberOfLines={1}>
                {label}
              </Text>
            </View>
            <Text style={styles.value}>{value}</Text>
            <Text style={styles.hint} numberOfLines={1}>
              {hint}
            </Text>
          </View>
        );
      })}
    </ScrollView>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    row: { paddingHorizontal: 16, paddingVertical: 4, gap: 12 },
    card: { width: 164, borderRadius: 18, padding: 14, paddingTop: 16, overflow: 'hidden', gap: 6 },
    bar: { position: 'absolute', top: 0, left: 0, right: 0, height: 3 },
    head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    badge: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    label: { flex: 1, fontSize: 11, fontWeight: '800', letterSpacing: 0.3 },
    value: { fontSize: 30, fontWeight: '800', color: c.text, marginTop: 4 },
    hint: { fontSize: 12, color: c.textSecondary },
  });

export default memo(StatCardsRow);
