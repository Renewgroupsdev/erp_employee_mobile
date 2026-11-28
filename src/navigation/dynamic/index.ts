export type { AppNavConfig, TabItemConfig } from './navConfig.types';
export { NavConfigService, useNavConfig } from './navConfigStore';
export {
  DEFAULT_NAV_CONFIG,
  RESTRICTED_NAV_CONFIG,
  ROLE_NAV_CONFIGS,
  TAB_HOME,
  TAB_PROFILE,
  TAB_ATTENDANCE,
  TAB_RESTRICTED,
} from './navConfigPresets';
export { resolveNavConfig } from './resolveNavConfig';
export { NavPlan } from './navPlan';
export { SCREEN_REGISTRY, SCREEN_REQUIREMENTS } from './screenRegistry';
export { ICON_REGISTRY } from './iconRegistry';
