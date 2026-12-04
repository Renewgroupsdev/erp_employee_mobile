import { ComponentType } from 'react';

/**
 * SCREEN REGISTRY
 * Every screen a tab is allowed to show.
 * Key = the "screen" value in a tab config.
 *
 * require() inside a function = the file loads only when the tab is first opened.
 *
 * To add a screen: add one line here (and its requirement below),
 * then use its key in a tab config.
 */
export const SCREEN_REGISTRY: Record<string, () => ComponentType<any>> = {
  // Common Home: loads the dashboard named in the config
  home: () => require('../../features/dashboard/view/DashboardHostScreen').default,

  profile: () => require('../../features/profile/view/ProfileScreen').default,
  attendance: () => require('../../features/attendance/view/AttendanceScreen').default,

};

export const hasScreen = (key: string) =>
  Object.prototype.hasOwnProperty.call(SCREEN_REGISTRY, key);
