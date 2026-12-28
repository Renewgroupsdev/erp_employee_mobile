import React, { useMemo } from 'react';
import {
  BottomTabBarProps,
  BottomTabNavigationOptions,
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';

import useAppTheme from '../core/theme/useAppTheme';
import { MainTabParamList } from './types';
import { useNavConfig } from './dynamic/navConfigStore';
import { SCREEN_REGISTRY } from './dynamic/screenRegistry';
import { getTabBarIcon } from './dynamic/iconRegistry';
import AppTabBar from './components/AppTabBar';
import AttendanceMonitor from '../features/attendance/view/AttendanceMonitor';
import { useCallUploads } from '../features/callOutcome/viewmodel/useCallUploads';
import { usePushNotifications } from '../features/notifications/viewmodel/usePushNotifications';

const Tab = createBottomTabNavigator<MainTabParamList>();

// Defined once outside the component: never recreated
const renderTabBar = (props: BottomTabBarProps) => <AppTabBar {...props} />;

/**
 * Bottom tabs built from the nav config.
 * Change the config (NavConfigService.set) and the tabs update.
 */
const MainTabNavigator = () => {
  const colors = useAppTheme();
  const config = useNavConfig();
  usePushNotifications();
  useCallUploads();

  const screenOptions = useMemo<BottomTabNavigationOptions>(
    () => ({
      headerStyle: { backgroundColor: colors.primary },
      headerTintColor: colors.headerText,
      headerTitleStyle: { fontWeight: '600' },
      headerShadowVisible: false,
      sceneStyle: { backgroundColor: colors.background },
      lazy: true, // a tab loads only when first opened
      freezeOnBlur: true, // hidden tabs stop re-rendering
    }),
    [colors],
  );

  // Rebuilt only when the tabs change
  const tabs = useMemo(
    () =>
      config.tabs.map(tab => {
        const options: BottomTabNavigationOptions = {
          title: tab.title ?? tab.label,
          tabBarLabel: tab.label,
          tabBarIcon: getTabBarIcon(tab.icon),
          tabBarBadge: tab.badge ?? undefined,
          headerShown: tab.headerShown ?? true,
        };

        return {
          key: tab.key,
          getComponent: SCREEN_REGISTRY[tab.screen],
          params: tab.params,
          options,
        };
      }),
    [config.tabs],
  );

  return (
    <>
    <Tab.Navigator
      // New tab structure = clean rebuild (badge changes don't rebuild)
      key={config.id}
      initialRouteName={config.initialTab}
      screenOptions={screenOptions}
      tabBar={renderTabBar}
    >
      {tabs.map(tab => (
        <Tab.Screen
          key={tab.key}
          name={tab.key}
          getComponent={tab.getComponent}
          initialParams={tab.params}
          options={tab.options}
        />
      ))}
    </Tab.Navigator>

    {/* Attendance range watcher: alert + auto logout on every tab */}
    <AttendanceMonitor />
    </>
  );
};

export default MainTabNavigator;
