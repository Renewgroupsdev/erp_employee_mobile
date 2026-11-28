import { ComponentType } from 'react';

import type { Permission } from '../../core/permissions';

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

  // Fallback for unsupported roles
  restricted: () => require('../../features/access/view/AccessRestrictedScreen').default,
};

/**
 * Permissions a user needs before a tab for this screen is shown.
 * Applies to EVERY tab config, including one sent by the server,
 * so a server config can never add a screen the role may not open.
 * A screen with no entry here has no requirement (only `restricted`).
 */
export const SCREEN_REQUIREMENTS: Record<string, readonly Permission[]> = {
  home: ['dashboard.view'],
  profile: ['profile.view'],
  attendance: ['attendance.view'],
};

export const hasScreen = (key: string) =>
  Object.prototype.hasOwnProperty.call(SCREEN_REGISTRY, key);
