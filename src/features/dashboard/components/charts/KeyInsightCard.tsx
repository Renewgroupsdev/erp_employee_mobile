import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { BulbIcon } from '../../../../shared/icons/Icons';

interface Props {
  text: string;
  /** Green for income, red for expense */
  tone: 'income' | 'expense';
}

/** "Key insight" banner under the chart: bulb badge + one sentence about the data */
const KeyInsightCard = ({ text, tone }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const income = tone === 'income';
  const accent = income ? colors.brandGreen : colors.error;
  const textAccent = income ? colors.successText : colors.error;

  return (
    <View
      accessible
      accessibilityLabel={`Key insight. ${text}`}
      style={[
        styles.card,
        {
          backgroundColor: income ? colors.successSoft : colors.errorBackground,
          borderColor: accent,
        },
      ]}
    >
      <View style={[styles.badge, { backgroundColor: accent }]}>
        <BulbIcon color="#FFFFFF" size={18} strokeWidth={2} />
      </View>
      <View style={styles.text}>
        <Text style={[styles.title, { color: textAccent }]}>Key insight</Text>
        <Text style={styles.body}>{text}</Text>
      </View>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 12,
      borderRadius: 16,
      borderWidth: StyleSheet.hairlineWidth,
    },
    badge: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    text: { flex: 1, gap: 2 },
    title: { fontSize: 13, fontWeight: '800' },
    body: { fontSize: 12.5, lineHeight: 17, color: c.text },
  });

export default memo(KeyInsightCard);
