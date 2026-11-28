import React, { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ThemeProvider from '../../core/theme/ThemeProvider';

interface Props {
  children: ReactNode;
}

/**
 * All app-wide providers in one place.
 * Optional use in App.tsx:
 *   <AppProviders><AppNavigator /></AppProviders>
 */
const AppProviders = ({ children }: Props) => (
  <SafeAreaProvider>
    <ThemeProvider>{children}</ThemeProvider>
  </SafeAreaProvider>
);

export default AppProviders;
