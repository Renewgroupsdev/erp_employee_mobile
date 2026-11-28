import { DefaultTheme, DarkTheme, Theme } from '@react-navigation/native';
import { AppTheme } from '../core/theme/theme.types';

/** Maps your app theme to React Navigation's theme */
export const createNavigationTheme = ({ isDark, colors }: AppTheme): Theme => {
  const base = isDark ? DarkTheme : DefaultTheme;

  return {
    ...base,
    dark: isDark,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.text,
      border: colors.border,
      notification: colors.error,
    },
  };
};
