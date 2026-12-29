import React, { useEffect, useMemo } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import {
  createNativeStackNavigator,
  NativeStackNavigationOptions,
} from '@react-navigation/native-stack';

import { useAppThemeContext } from '../core/theme/useAppTheme';
import { setUnauthorizedHandler } from '../core/api';
import { AppAlert } from '../shared/alert';
import { PushService } from '../core/push/pushService';
import { SessionStorage } from '../core/storage/sessionStorage';
import { RootStackParamList } from './types';
import { Routes } from './routes';
import { screens } from './screens';
import { navigationRef, NavigationService } from './navigationRef';
import { createNavigationTheme } from './navigationTheme';

const Stack = createNativeStackNavigator<RootStackParamList>();

/** A screen is fully shown: remove the cover of a tapped notification (does nothing without one) */
const screenListeners = {
  transitionEnd: (e: { data: { closing: boolean } }) => {
    if (!e.data.closing) {
      PushService.uncover();
    }
  },
};

const AppNavigator = () => {
  const theme = useAppThemeContext();
  const { colors } = theme;

  const navigationTheme = useMemo(() => createNavigationTheme(theme), [theme]);

  const screenOptions = useMemo<NativeStackNavigationOptions>(
    () => ({
      headerStyle: { backgroundColor: colors.primary },
      headerTintColor: colors.headerText,
      headerTitleStyle: { fontWeight: '600' },
      headerShadowVisible: false,
      headerBackButtonDisplayMode: 'minimal',
      contentStyle: { backgroundColor: colors.background },
      animation: 'slide_from_right',
      freezeOnBlur: true, // screens under the top one stop re-rendering
    }),
    [colors],
  );

  // Session expired (401) on any API -> back to Login
  useEffect(() => {
    setUnauthorizedHandler(suspended => {
      SessionStorage.clearSession();
      const current = navigationRef.getCurrentRoute()?.name;
      // On Login, a 401 just means wrong password: stay there
      if (current !== Routes.Login && current !== Routes.Splash) {
        NavigationService.reset(Routes.Login);
      }
      if (suspended) {
        AppAlert.show('Account suspended', suspended, undefined, { tone: 'danger' });
      }
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  return (
    <NavigationContainer ref={navigationRef} theme={navigationTheme}>
      <Stack.Navigator initialRouteName={Routes.Splash} screenOptions={screenOptions} screenListeners={screenListeners}>
        {screens.map(({ name, component, options }) => (
          <Stack.Screen key={name} name={name} component={component} options={options} />
        ))}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;