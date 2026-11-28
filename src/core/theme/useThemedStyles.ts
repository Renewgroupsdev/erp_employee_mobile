import { useMemo } from 'react';

import { ThemeColors } from './colors';
import { useAppThemeContext } from './useAppTheme';

/**
 * Builds a StyleSheet from the current theme.
 * The styles rebuild only when the theme changes.
 *
 *   const makeStyles = (c: ThemeColors) => StyleSheet.create({ box: { backgroundColor: c.card } });
 *   const styles = useThemedStyles(makeStyles);
 *
 * Keep makeStyles OUTSIDE the component so it stays the same function.
 */
const useThemedStyles = <T>(factory: (colors: ThemeColors, isDark: boolean) => T): T => {
  const { colors, isDark } = useAppThemeContext();
  return useMemo(() => factory(colors, isDark), [factory, colors, isDark]);
};

export default useThemedStyles;
