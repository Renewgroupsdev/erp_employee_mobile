import { ThemeColors } from './colors';

/** system = follow the phone setting */
export type ThemeMode = 'system' | 'light' | 'dark';

export interface AppTheme {
  /** What is shown right now */
  isDark: boolean;
  colors: ThemeColors;
  /** What the user picked in Settings */
  mode: ThemeMode;
  /** Change theme from anywhere (saved for the next app start) */
  setMode: (mode: ThemeMode) => void;
}
