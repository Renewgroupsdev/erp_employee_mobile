import React, { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  StatusBar,
  useColorScheme,
  Platform,
  StyleSheet,
} from 'react-native';
import {
  SafeAreaView,
  SafeAreaProvider,
} from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { ThemeContext } from './ThemeContext';
import { lightColors, darkColors } from './colors';
import { AppTheme, ThemeMode } from './theme.types';

interface Props {
  children: ReactNode;
}

const NativeStatusBar = StatusBar as React.ComponentType<any>;

// v2: the old key can hold 'light' from a build that had a theme switch; no screen can change it now
const STORAGE_KEY = '@app/theme_mode_v2';

const isThemeMode = (value: unknown): value is ThemeMode =>
  value === 'system' || value === 'light' || value === 'dark';

const ThemeProvider = ({ children }: Props) => {
  const systemIsDark = useColorScheme() === 'dark';
  const [mode, setModeState] = useState<ThemeMode>('system');

  // Load the saved choice once
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then(saved => {
        if (active && isThemeMode(saved)) {
          setModeState(saved);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => undefined);
  }, []);

  const isDark = mode === 'system' ? systemIsDark : mode === 'dark';

  // Memoized so screens only re-render when the theme really changes
  const theme = useMemo<AppTheme>(
    () => ({
      isDark,
      mode,
      setMode,
      colors: isDark ? darkColors : lightColors,
    }),
    [isDark, mode, setMode],
  );

  const { colors } = theme;

  return (
    <ThemeContext.Provider value={theme}>
      <SafeAreaView
        edges={['top']}
        style={[styles.flex, { backgroundColor: colors.primary }]}
      >
        {/* Global StatusBar: primary is dark green in both modes,
            so icons must always be light */}
        <NativeStatusBar
          hidden={false}
          backgroundColor={
            Platform.OS === 'android' ? colors.primary : 'transparent'
          }
          barStyle="light-content"
          translucent={false}
        />

        {/* Nested provider: top inset is already handled above,
            so navigation headers won't add it a second time */}
        <SafeAreaProvider>
          <View style={[styles.flex, { backgroundColor: colors.background }]}>
            {children}
          </View>
        </SafeAreaProvider>
      </SafeAreaView>
    </ThemeContext.Provider>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
});

export default ThemeProvider;
