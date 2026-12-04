import { AppNavConfig, TabItemConfig } from './navConfig.types';

/* ------------------------------------------------------------------
 * Reusable tabs
 * ------------------------------------------------------------------ */
export const TAB_HOME: TabItemConfig = {
  key: 'home',
  screen: 'home',
  label: 'Home',
  icon: 'home',
  headerShown: false, // hide the top bar on the dashboard
};

export const TAB_PROFILE: TabItemConfig = {
  key: 'profile',
  screen: 'profile',
  label: 'Profile',
  icon: 'user',
};

export const TAB_ATTENDANCE: TabItemConfig = {
  key: 'attendance',
  screen: 'attendance',
  label: 'Attendance',
  icon: 'attendance',
  headerShown: false, // the screen draws its own white header
};

/* ------------------------------------------------------------------
 * THE navigation setup: one dashboard and the same bottom bar for everyone.
 *  - dashboard: id of a dashboard config (features/dashboard/registry/dashboardRegistry.ts)
 * ------------------------------------------------------------------ */
export const DEFAULT_NAV_CONFIG: AppNavConfig = {
  id: 'main',
  dashboard: 'main',
  initialTab: 'home',
  // Bottom bar: Home, [Quick button], Attendance, Profile
  // (the Quick button is not a tab: it opens the dashboard quick actions)
  tabs: [TAB_HOME, TAB_ATTENDANCE, TAB_PROFILE],
};
