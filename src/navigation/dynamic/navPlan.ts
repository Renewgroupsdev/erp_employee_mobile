import { AppNavConfig } from './navConfig.types';
import { DEFAULT_NAV_CONFIG } from './navConfigPresets';
import { NavConfigService } from './navConfigStore';
import { NavigationService } from '../navigationRef';
import { Routes } from '../routes';

/** There is one dashboard: whatever the server or the device saved, the dashboard id is fixed */
const withDashboard = (config?: Partial<AppNavConfig> | null): Partial<AppNavConfig> => ({
  ...config,
  dashboard: DEFAULT_NAV_CONFIG.dashboard,
});

/** Applies the bottom navigation for the logged-in user. */
export const NavPlan = {
  /**
   * After login: apply the tabs and open them
   * (clears history: back won't return to Login).
   * serverNavConfig = the navConfig from the login response, if any.
   */
  async open(serverNavConfig?: Partial<AppNavConfig> | null) {
    await NavConfigService.set(withDashboard(serverNavConfig));
    NavigationService.reset(Routes.MainTabs);
  },

  /** After the session was restored from storage (Splash): re-check the saved config. */
  async refresh() {
    await NavConfigService.set(withDashboard(NavConfigService.get()));
  },
};
