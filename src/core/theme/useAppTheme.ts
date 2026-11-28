import { useContext } from 'react';
import { ThemeContext } from './ThemeContext';

/** Full theme: { isDark, colors } */
export const useAppThemeContext = () => {
  const context = useContext(ThemeContext);

  if (context === undefined) {
    throw new Error('useAppTheme must be used inside ThemeProvider');
  }

  return context;
};

/** Only colors (same API you already use) */
const useAppTheme = () => useAppThemeContext().colors;

export default useAppTheme;
