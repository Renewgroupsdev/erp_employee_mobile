import { AccessData, accessAllows } from '../../core/access/accessStore';
import { AppNavConfig, TabItemConfig } from './navConfig.types';
import { DEFAULT_NAV_CONFIG, TAB_ATTENDANCE, TAB_HOME, TAB_PROFILE } from './navConfigPresets';
import { NavConfigService } from './navConfigStore';
import { NavigationService } from '../navigationRef';
import { Routes } from '../routes';

/** There is one dashboard: whatever the server or the device saved, the dashboard id is fixed */
const withDashboard = (config?: Partial<AppNavConfig> | null): Partial<AppNavConfig> => ({
  ...config,
  dashboard: DEFAULT_NAV_CONFIG.dashboard,
});

const KNOWN_TABS: Record<string, TabItemConfig> = { home: TAB_HOME, attendance: TAB_ATTENDANCE, profile: TAB_PROFILE };

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Server `nav` tabs -> tab configs. Tabs the user has no permission for are dropped;
 * unknown screens are dropped later by sanitizeNavConfig. No server tabs = undefined (app default).
 */
export const navFromAccess = (access?: AccessData | null): Partial<AppNavConfig> | undefined => {
  if (!access || !access.nav || access.nav.length === 0) {
    return undefined;
  }
  const tabs = access.nav
    .filter(t => accessAllows(access, t.permission))
    .map<TabItemConfig>(t => {
      const base = KNOWN_TABS[t.screen ?? t.key];
      return {
        ...(base ?? { screen: t.screen ?? t.key, label: titleCase(t.key), icon: t.icon ?? 'home' }),
        key: t.key,
        ...(t.screen ? { screen: t.screen } : null),
        ...(t.label ? { label: t.label } : null),
        ...(t.icon ? { icon: t.icon } : null),
      };
    });
  return tabs.length ? { tabs } : undefined;
};

/** Applies the bottom navigation for the logged-in user. */
export const NavPlan = {
  /**
   * After login: apply the tabs and open them
   * (clears history: back won't return to Login).
   * serverNavConfig = the navConfig from the login response, if any.
   */
  async open(serverNavConfig?: Partial<AppNavConfig> | null, access?: AccessData | null) {
    await NavConfigService.set(withDashboard(serverNavConfig ?? navFromAccess(access)));
    NavigationService.reset(Routes.MainTabs);
  },

  /** After the session was restored from storage (Splash): re-check the saved config. */
  async refresh(access?: AccessData | null) {
    await NavConfigService.set(withDashboard(navFromAccess(access) ?? NavConfigService.get()));
  },
};
