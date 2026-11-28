import { KNOWN_ROLES, KnownRole } from '../../core/auth/roles';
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

/** The only tab an unsupported role gets (1 tab = bottom bar hidden) */
export const TAB_RESTRICTED: TabItemConfig = {
  key: 'restricted',
  screen: 'restricted',
  label: 'Access',
  icon: 'user',
  headerShown: false,
};

/* ------------------------------------------------------------------
 * Fail-closed config: unknown role, no role, or nothing allowed.
 * Also the fallback used by sanitizeNavConfig. It never shows a dashboard.
 * ------------------------------------------------------------------ */
export const RESTRICTED_NAV_CONFIG: AppNavConfig = {
  id: 'restricted',
  dashboard: 'restricted',
  initialTab: 'restricted',
  tabs: [TAB_RESTRICTED],
};

export const DEFAULT_NAV_CONFIG = RESTRICTED_NAV_CONFIG;

/* ------------------------------------------------------------------
 * THE navigation setup per role (single source; replaces NAV_PLANS + NAV_PRESETS).
 *  - dashboard: id of a dashboard config (features/dashboard/registry/dashboardRegistry.ts)
 *  - tabs: filtered again at runtime by the user's permissions (resolveNavConfig)
 * Add a role here AND in KNOWN_ROLES / ROLE_PERMISSIONS.
 * ------------------------------------------------------------------ */
export const ROLE_NAV_CONFIGS: Record<KnownRole, AppNavConfig> = {
  [KNOWN_ROLES.BRANCH_MANAGER]: {
    id: 'branchManager',
    dashboard: 'branchManager',
    initialTab: 'home',
    // Bottom bar: Home, [Quick button], Attendance, Profile
    // (the Quick button is not a tab: it opens this role's dashboard quick actions)
    tabs: [TAB_HOME, TAB_ATTENDANCE, TAB_PROFILE],
  },

  // Admin: same bottom bar and dashboard design as the Branch Manager
  [KNOWN_ROLES.ADMIN]: {
    id: 'admin',
    dashboard: 'admin',
    initialTab: 'home',
    tabs: [TAB_HOME, TAB_ATTENDANCE, TAB_PROFILE],
  },

  // HR: Home (the "My work" dashboard), Attendance, Profile (no quick actions, so no Quick button)
  [KNOWN_ROLES.HR]: {
    id: 'hr',
    dashboard: 'hr',
    initialTab: 'home',
    tabs: [TAB_HOME, TAB_ATTENDANCE, TAB_PROFILE],
  },

  // Telecaller flow: Home (dashboard), [Quick button], Attendance, Profile.
  // Lead / call screens will be added here as tabs once they exist.
  [KNOWN_ROLES.TELECALLER]: {
    id: 'telecaller',
    dashboard: 'telecaller',
    initialTab: 'home',
    tabs: [TAB_HOME, TAB_ATTENDANCE, TAB_PROFILE],
  },
};
