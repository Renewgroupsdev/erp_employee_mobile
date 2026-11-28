import React, { memo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { SearchIcon } from '../../icons/SearchIcon';
import { cardShadow, getTint, Tint } from '../tint';

/**
 * REUSABLE LIST PARTS: the same look for every list screen (Leads, Follow-ups, ...).
 *   StatCards   -> count cards you swipe sideways
 *   SearchField -> rounded search box
 *   FilterChips -> one-of-many chips you swipe sideways
 *   ListHeader  -> the three above, stacked (use as a FlatList header)
 */
export interface StatCardData {
  key: string;
  label: string;
  value: string;
  hint: string;
  tint: Tint;
}

export const StatCards = memo(({ cards }: { cards: readonly StatCardData[] }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsRow}>
      {cards.map(card => {
        const tint = getTint(colors, card.tint);
        return (
          <View
            key={card.key}
            style={[styles.statCard, { backgroundColor: tint.tile }, cardShadow(colors, isDark, false)]}
          >
            <View style={[styles.statDot, { backgroundColor: tint.fg }]} />
            <Text style={[styles.statLabel, { color: tint.fg }]} numberOfLines={1}>
              {card.label}
            </Text>
            <Text style={styles.statValue}>{card.value}</Text>
            <Text style={styles.statHint} numberOfLines={1}>
              {card.hint}
            </Text>
          </View>
        );
      })}
    </ScrollView>
  );
});

export const SearchField = memo(
  ({ value, onChange, placeholder }: { value: string; onChange: (t: string) => void; placeholder: string }) => {
    const { colors } = useAppThemeContext();
    const styles = useThemedStyles(makeStyles);
    return (
      <View style={styles.search}>
        <SearchIcon color={colors.textSecondary} size={18} />
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={colors.placeholder}
          style={styles.searchInput}
          returnKeyType="search"
          autoCorrect={false}
          clearButtonMode="while-editing"
        />
      </View>
    );
  },
);

export const FilterChips = <K extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
}) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chipsRow}
      keyboardShouldPersistTaps="handled"
    >
      {options.map(o => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

export const ListHeader = <K extends string>({
  cards,
  query,
  onQuery,
  searchPlaceholder,
  filters,
  filter,
  onFilter,
}: {
  cards: readonly StatCardData[];
  query: string;
  onQuery: (t: string) => void;
  searchPlaceholder: string;
  filters: readonly { key: K; label: string }[];
  filter: K;
  onFilter: (k: K) => void;
}) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.headerWrap}>
      <StatCards cards={cards} />
      <SearchField value={query} onChange={onQuery} placeholder={searchPlaceholder} />
      <FilterChips options={filters} value={filter} onChange={onFilter} />
    </View>
  );
};

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    headerWrap: { gap: 14, paddingTop: 14, paddingBottom: 4 },
    statsRow: { paddingHorizontal: 16, gap: 10 },
    statCard: {
      width: 142,
      borderRadius: 18,
      padding: 14,
      gap: 2,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
    },
    statDot: { width: 8, height: 8, borderRadius: 4, marginBottom: 6 },
    statLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4, textTransform: 'uppercase' },
    statValue: { fontSize: 28, fontWeight: '800', color: c.text, marginTop: 2 },
    statHint: { fontSize: 12, color: c.textSecondary },
    search: {
      marginHorizontal: 16,
      height: 48,
      borderRadius: 16,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
    },
    searchInput: { flex: 1, fontSize: 15, color: c.text, paddingVertical: 0 },
    chipsRow: { paddingHorizontal: 16, gap: 8 },
    chip: {
      paddingHorizontal: 14,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
    },
    chipActive: { backgroundColor: c.primary, borderColor: c.primary },
    chipText: { fontSize: 13, fontWeight: '700', color: c.textSecondary },
    chipTextActive: { color: c.buttonText },
  });
