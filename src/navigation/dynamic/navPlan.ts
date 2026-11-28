import { RoleSource } from '../../core/auth/roles';
import { AppNavConfig } from './navConfig.types';
import { NavConfigService } from './navConfigStore';
import { resolveNavConfig } from './resolveNavConfig';
import { NavigationService } from '../navigationRef';
import { Routes } from '../routes';

/**
 * Applies the navigation for the logged-in user.
 * The decision itself lives in resolveNavConfig() (role + permissions + precedence policy).
 */
export const NavPlan = {
  /**
   * After login: apply the user's navigation and open the tabs
   * (clears history: back won't return to Login).
   * serverNavConfig = the navConfig from the login response, if any.
   */
  async open(user: RoleSource | null | undefined, serverNavConfig?: Partial<AppNavConfig> | null) {
    await NavConfigService.set(resolveNavConfig(user, serverNavConfig));
    NavigationService.reset(Routes.MainTabs);
  },

  /**
   * After the session was restored from storage (Splash): resolve again from the
   * restored user, so the saved config can never outlive a role or permission change.
   * The config saved on the device is treated like a server config (narrow / reorder only).
   */
  async refresh(user: RoleSource | null | undefined) {
    await NavConfigService.set(resolveNavConfig(user, NavConfigService.get()));
  },

  /** Re-resolve while already inside the app (e.g. permissions changed). No reset. */
  async reapply(user: RoleSource | null | undefined) {
    await NavConfigService.set(resolveNavConfig(user, null));
  },
};
