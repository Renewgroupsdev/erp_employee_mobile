import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../core/theme/colors';
import { useAppThemeContext } from '../../core/theme/useAppTheme';
import useThemedStyles from '../../core/theme/useThemedStyles';

export type PillTone = 'red' | 'orange' | 'green' | 'blue' | 'purple' | 'gray';

export const getPillColors = (c: ThemeColors, tone: PillTone) => {
  switch (tone) {
    case 'red':
      return { bg: c.errorBackground, fg: c.error };
    case 'orange':
      return { bg: c.tintOrangeBg, fg: c.tintOrange };
    case 'green':
      return { bg: c.successSoft, fg: c.successText };
    case 'purple':
      return { bg: c.tintPurpleBg, fg: c.tintPurple };
    case 'gray':
      return { bg: c.mutedChip, fg: c.textSecondary };
    case 'blue':
    default:
      return { bg: c.primarySoft, fg: c.primarySoftText };
  }
};

interface Props {
  label: string;
  tone: PillTone;
  /** UPPERCASE small label (status) instead of normal text */
  uppercase?: boolean;
}

/** Small rounded status label ("OUT OF STOCK", "Expired 2 days ago", a count...) */
const Pill = ({ label, tone, uppercase = false }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const { bg, fg } = getPillColors(colors, tone);

  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text
        style={[styles.text, uppercase && styles.upper, { color: fg }]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
};

const makeStyles = (_c: ThemeColors) =>
  StyleSheet.create({
    pill: {
      alignSelf: 'flex-start',
      paddingHorizontal: 9,
      paddingVertical: 3,
      borderRadius: 999,
    },
    text: { fontSize: 11, fontWeight: '800' },
    upper: { fontSize: 10, letterSpacing: 0.5, textTransform: 'uppercase' },
  });

export default memo(Pill);
