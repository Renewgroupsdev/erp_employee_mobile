import React, { ComponentType } from 'react';

import { KNOWN_ROLES, KnownRole } from '../../../core/auth/roles';
import { adminDashboard } from '../configs/adminDashboard';
import { branchManagerDashboard } from '../configs/branchManagerDashboard';
import { hrDashboard } from '../configs/hrDashboard';
import { telecallerDashboard } from '../configs/telecallerDashboard';
import { DashboardConfig, QuickAction } from '../types/DashboardTypes';

/**
 * DASHBOARD REGISTRY
 *
 * 1. DASHBOARD_CONFIGS: dashboards built by the shared engine (DashboardScreen).
 *    Key = the `dashboard` value in a nav config.
 *    To add one: write a DashboardConfig in ../configs and add it here.
 *
 * 2. CUSTOM_DASHBOARDS: a role whose needs genuinely differ can register a full custom
 *    screen instead. It is loaded lazily (require inside a function).
 *
 * Which dashboard a role gets is decided in navigation/dynamic/navConfigPresets.ts
 * (ROLE_NAV_CONFIGS[role].dashboard). ROLE_DASHBOARDS below documents / checks that mapping.
 */
export const DASHBOARD_CONFIGS: Record<string, DashboardConfig> = {
  [branchManagerDashboard.id]: branchManagerDashboard,
  [telecallerDashboard.id]: telecallerDashboard,
  [adminDashboard.id]: adminDashboard,
  [hrDashboard.id]: hrDashboard,
};

const CUSTOM_DASHBOARDS: Record<string, () => ComponentType<any>> = {
  // Legacy placeholder screen, not used by any role
  home: () => require('../../home/view/HomeScreen').default,
};

/** Role -> dashboard id (must match ROLE_NAV_CONFIGS) */
export const ROLE_DASHBOARDS: Record<KnownRole, string> = {
  [KNOWN_ROLES.BRANCH_MANAGER]: 'branchManager',
  [KNOWN_ROLES.TELECALLER]: 'telecaller',
  [KNOWN_ROLES.ADMIN]: 'admin',
  [KNOWN_ROLES.HR]: 'hr',
};

const loadUnknownDashboard = (): ComponentType<any> =>
  require('../view/UnknownDashboard').default;

export const getDashboardConfig = (key: string): DashboardConfig | undefined =>
  Object.prototype.hasOwnProperty.call(DASHBOARD_CONFIGS, key) ? DASHBOARD_CONFIGS[key] : undefined;

/**
 * The quick actions of a dashboard: the actions of its QUICK_ACTIONS widget that the user has
 * permission for (the widget's own permission too), in the dashboard's order, at most `limit`.
 * The bottom bar's Quick button loads exactly these, so the dashboard and the button always
 * show the same shortcuts (the button just has room for fewer).
 */
export const getDashboardQuickActions = (
  dashboardId: string,
  granted: ReadonlySet<string>,
  limit: number,
): readonly QuickAction[] => {
  const widget = getDashboardConfig(dashboardId)?.widgets.find(w => w.type === 'QUICK_ACTIONS');
  if (widget?.type !== 'QUICK_ACTIONS') {
    return [];
  }
  if (!(widget.requires ?? []).every(p => granted.has(p))) {
    return [];
  }
  return widget.settings.actions
    .filter(action => (action.requires ?? []).every(p => granted.has(p)))
    .slice(0, limit);
};

export const hasDashboard = (key: string) =>
  getDashboardConfig(key) !== undefined ||
  Object.prototype.hasOwnProperty.call(CUSTOM_DASHBOARDS, key);

// Each dashboard component is created once, then reused
const cache = new Map<string, ComponentType<any>>();

export const getDashboard = (key: string): ComponentType<any> => {
  const cached = cache.get(key);
  if (cached) {
    return cached;
  }

  let component: ComponentType<any>;
  const config = getDashboardConfig(key);

  if (config) {
    const DashboardScreen: ComponentType<any> = require('../view/DashboardScreen').default;
    const Bound = () => React.createElement(DashboardScreen, { config });
    Bound.displayName = `Dashboard(${config.id})`;
    component = Bound;
  } else if (Object.prototype.hasOwnProperty.call(CUSTOM_DASHBOARDS, key)) {
    component = CUSTOM_DASHBOARDS[key]();
  } else {
    if (__DEV__) {
      console.warn(`[dashboard] Unknown dashboard "${key}". Showing fallback.`);
    }
    component = loadUnknownDashboard();
  }

  cache.set(key, component);
  return component;
};
