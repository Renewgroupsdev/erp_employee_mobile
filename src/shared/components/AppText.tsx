import React, { memo } from 'react';
import { StyleSheet, Text, TextProps } from 'react-native';

import useAppTheme from '../../core/theme/useAppTheme';
import { ThemeColors } from '../../core/theme/colors';

type Variant = 'title' | 'subtitle' | 'body' | 'caption';

interface Props extends TextProps {
  variant?: Variant;
  color?: keyof ThemeColors;
}

/** Themed text: screens never need to pick text colors */
const AppText = ({ variant = 'body', color, style, ...rest }: Props) => {
  const colors = useAppTheme();

  const textColor = color
    ? colors[color]
    : variant === 'caption'
    ? colors.textSecondary
    : colors.text;

  return <Text style={[styles[variant], { color: textColor }, style]} {...rest} />;
};

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '700', lineHeight: 32 },
  subtitle: { fontSize: 18, fontWeight: '600', lineHeight: 24 },
  body: { fontSize: 16, lineHeight: 22 },
  caption: { fontSize: 14, lineHeight: 20 },
});

export default memo(AppText);
