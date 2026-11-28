import React, { memo, ReactNode } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { ThemeColors } from '../../core/theme/colors';
import { useAppThemeContext } from '../../core/theme/useAppTheme';
import useThemedStyles from '../../core/theme/useThemedStyles';
import { cardShadow } from './tint';

interface Props {
  children: ReactNode;
  /** Overrides (padding, gap, ...) */
  style?: StyleProp<ViewStyle>;
}

/**
 * The standard dashboard card: theme surface, light border, soft shadow, 18px corners.
 * Use it for any card so every dashboard looks the same (charts, lists, summaries).
 */
const SurfaceCard = ({ children, style }: Props) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  return <View style={[styles.card, cardShadow(colors, isDark, false), style]}>{children}</View>;
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: {
      width: '100%',
      borderRadius: 18,
      padding: 14,
      gap: 12,
      backgroundColor: c.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
    },
  });

export default memo(SurfaceCard);
