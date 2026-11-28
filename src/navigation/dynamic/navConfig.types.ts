/**
 * One bottom tab. This exact shape can come from your API (JSON).
 */
export interface TabItemConfig {
  /** Unique tab name, e.g. "home", "profile" */
  key: string;
  /** Which screen to show: a key from screenRegistry.ts */
  screen: string;
  /** Text under the icon */
  label: string;
  /** Which icon: a key from iconRegistry.tsx */
  icon: string;
  /** Header title (defaults to label) */
  title?: string;
  /** Number or text badge on the icon. null / undefined = no badge */
  badge?: number | string | null;
  /** Show the green header on this tab (default true) */
  headerShown?: boolean;
  /** Extra data for the screen, read as route.params */
  params?: Record<string, unknown>;
  /**
   * Permissions needed to show this tab (all of them). Added on top of the screen's own
   * requirement in screenRegistry (SCREEN_REQUIREMENTS). Unknown keys = tab hidden.
   */
  requires?: string[];
}

/**
 * Whole bottom navigation setup for the logged-in user.
 */
export interface AppNavConfig {
  /** Identifies this setup. When tabs change, the tab navigator rebuilds. */
  id: string;
  /** Which dashboard the common Home screen loads: key from features/dashboard/registry/dashboardRegistry.ts */
  dashboard: string;
  /** Tab that opens first (defaults to the first tab) */
  initialTab?: string;
  /** Tabs in display order. Only 1 tab = bottom bar is hidden. */
  tabs: TabItemConfig[];
}
