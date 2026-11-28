import { resolveRole, RoleSource } from '../../core/auth/roles';
import { hasAll, resolvePermissions } from '../../core/permissions';
import { AppNavConfig, TabItemConfig } from './navConfig.types';
import { RESTRICTED_NAV_CONFIG, ROLE_NAV_CONFIGS } from './navConfigPresets';
import { sanitizeNavConfig } from './navConfig.utils';
import { SCREEN_REQUIREMENTS } from './screenRegistry';

/**
 * ====================================================================
 *  NAV CONFIG PRECEDENCE (the one policy)
 * ====================================================================
 *  1. Unknown / missing role  -> RESTRICTED config. A server navConfig is ignored.
 *  2. Known role              -> the role's config (ROLE_NAV_CONFIGS) is the base.
 *  3. A server navConfig (login response, or the one saved on this device) may only
 *     NARROW / REORDER the tabs: its tabs are kept when they are valid AND the user has
 *     the permissions for them. It can never add a tab the role may not open, and it
 *     never changes the dashboard (the role decides that).
 *     If nothing usable is left from it, the role's own tabs are used.
 *  4. Tabs the user lacks permission for are always removed.
 *  5. No tab left -> RESTRICTED config.
 *  6. The result always passes through sanitizeNavConfig.
 *
 * Client-side filtering only hides UI; the backend still authorizes every request.
 * ====================================================================
 */
export const resolveNavConfig = (
  user: RoleSource | null | undefined,
  serverNavConfig?: Partial<AppNavConfig> | null,
): AppNavConfig => {
  const { known, raw } = resolveRole(user);

  if (!known) {
    if (__DEV__) {
      console.warn(`[nav] Unsupported role "${raw ?? ''}". Showing restricted access.`);
    }
    return sanitizeNavConfig(RESTRICTED_NAV_CONFIG);
  }

  const base = ROLE_NAV_CONFIGS[known];
  const granted = resolvePermissions(user);

  const allowed = (tab: TabItemConfig) =>
    hasAll(granted, SCREEN_REQUIREMENTS[tab.screen]) && hasAll(granted, tab.requires);

  const baseTabs = base.tabs.filter(allowed);

  // Server tabs: validated first (unknown screens / bad shape dropped), then permission-filtered
  const serverTabs = serverNavConfig?.tabs
    ? sanitizeNavConfig({ tabs: serverNavConfig.tabs, initialTab: serverNavConfig.initialTab }).tabs
        // sanitizeNavConfig falls back to the restricted tab when nothing valid is left
        .filter(tab => tab.screen !== RESTRICTED_NAV_CONFIG.tabs[0].screen)
        .filter(allowed)
    : [];

  const tabs = serverTabs.length > 0 ? serverTabs : baseTabs;
  if (tabs.length === 0) {
    return sanitizeNavConfig(RESTRICTED_NAV_CONFIG);
  }

  const wantedInitial = serverTabs.length > 0 ? serverNavConfig?.initialTab : base.initialTab;

  return sanitizeNavConfig({
    id: base.id,
    dashboard: base.dashboard,
    initialTab: wantedInitial,
    tabs,
  });
};
