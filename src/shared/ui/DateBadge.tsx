import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../core/theme/colors';
import { useAppThemeContext } from '../../core/theme/useAppTheme';
import useThemedStyles from '../../core/theme/useThemedStyles';
import { getPillColors, PillTone } from './Pill';

interface Props {
  /** "NOV" */
  month: string;
  /** "25" */
  day: string;
  tone: PillTone;
}

/** Small calendar badge: colored month strip over a big day number */
const DateBadge = ({ month, day, tone }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const { fg } = getPillColors(colors, tone);

  return (
    <View style={styles.badge} accessibilityLabel={`${month} ${day}`}>
      <View style={[styles.month, { backgroundColor: fg }]}>
        <Text style={styles.monthText}>{month}</Text>
      </View>
      <Text style={styles.day}>{day}</Text>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    badge: {
      width: 44,
      borderRadius: 11,
      overflow: 'hidden',
      alignItems: 'center',
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
    },
    month: { width: '100%', alignItems: 'center', paddingVertical: 2 },
    monthText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.6, color: '#FFFFFF' },
    day: { fontSize: 18, fontWeight: '800', color: c.text, paddingVertical: 3 },
  });

export default memo(DateBadge);
