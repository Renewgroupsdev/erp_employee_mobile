import { AppNavConfig, TabItemConfig } from './navConfig.types';
import { hasScreen } from './screenRegistry';
import { DEFAULT_NAV_CONFIG, TAB_ATTENDANCE } from './navConfigPresets';

/** Old tabs saved on the device -> their replacement (Settings tab became Attendance) */
const LEGACY_TABS: Record<string, TabItemConfig> = {
  settings: TAB_ATTENDANCE,
};

const migrateTab = (tab: unknown): unknown =>
  tab && typeof tab === 'object' && typeof (tab as TabItemConfig).screen === 'string'
    ? LEGACY_TABS[(tab as TabItemConfig).screen] ?? tab
    : tab;

/** More than 5 bottom tabs is hard to use */
const MAX_TABS = 5;

const isValidTab = (tab: unknown): tab is TabItemConfig => {
  if (!tab || typeof tab !== 'object') {
    return false;
  }
  const t = tab as TabItemConfig;
  return (
    typeof t.key === 'string' &&
    t.key.length > 0 &&
    typeof t.screen === 'string' &&
    typeof t.label === 'string' &&
    typeof t.icon === 'string'
  );
};

/**
 * Makes any config safe to show (protects against bad API data):
 * - drops tabs with missing fields, unknown screens or duplicate keys
 * - max 5 tabs, never 0 (falls back to the default config)
 * - fixes initialTab and id
 */
export const sanitizeNavConfig = (
  input: Partial<AppNavConfig> | null | undefined,
): AppNavConfig => {
  const seen = new Set<string>();
  const rawTabs: unknown[] = Array.isArray(input?.tabs) ? input!.tabs.map(migrateTab) : [];

  const tabs = rawTabs
    .filter((tab): tab is TabItemConfig => {
      if (!isValidTab(tab) || seen.has(tab.key)) {
        return false;
      }
      if (!hasScreen(tab.screen)) {
        if (__DEV__) {
          console.warn(`[nav] Unknown screen "${tab.screen}" in tab "${tab.key}". Tab skipped.`);
        }
        return false;
      }
      seen.add(tab.key);
      return true;
    })
    .slice(0, MAX_TABS);

  const safeTabs = tabs.length > 0 ? tabs : DEFAULT_NAV_CONFIG.tabs;

  const dashboard =
    typeof input?.dashboard === 'string' && input.dashboard.length > 0
      ? input.dashboard
      : DEFAULT_NAV_CONFIG.dashboard;

  const initialTab = safeTabs.some(tab => tab.key === input?.initialTab)
    ? (input!.initialTab as string)
    : safeTabs[0].key;

  // Changes only when the structure changes (badges don't rebuild the tabs)
  const structureId = `${dashboard}|${safeTabs
    .map(tab => `${tab.key}:${tab.screen}`)
    .join(',')}`;

  const baseId = typeof input?.id === 'string' && input.id ? input.id : 'nav';

  return {
    id: `${baseId}|${structureId}`,
    dashboard,
    initialTab,
    tabs: safeTabs,
  };
};
