import React, { ComponentType } from 'react';

import { mainDashboard } from '../configs/mainDashboard';
import { AccessData } from '../../../core/access/accessStore';
import { roleAllowed, RoleGroup } from '../model/roles';
import { serverQuickActions } from './serverWidgets';
import { DashboardConfig, QuickAction } from '../types/DashboardTypes';

/**
 * DASHBOARD REGISTRY
 *
 * 1. DASHBOARD_CONFIGS: dashboards built by the shared engine (DashboardScreen).
 *    Key = the `dashboard` value in a nav config.
 *    To add one: write a DashboardConfig in ../configs and add it here.
 *
 */
export const DASHBOARD_CONFIGS: Record<string, DashboardConfig> = {
  [mainDashboard.id]: mainDashboard,
};

const loadUnknownDashboard = (): ComponentType<any> =>
  require('../view/UnknownDashboard').default;

export const getDashboardConfig = (key: string): DashboardConfig | undefined =>
  Object.prototype.hasOwnProperty.call(DASHBOARD_CONFIGS, key) ? DASHBOARD_CONFIGS[key] : undefined;

/**
 * The quick actions of a dashboard: the actions of its QUICK_ACTIONS widget, in the
 * dashboard's order, at most `limit`.
 * The bottom bar's Quick button loads exactly these, so the dashboard and the button always
 * show the same shortcuts (the button just has room for fewer).
 */
export const getDashboardQuickActions = (
  dashboardId: string,
  limit: number,
  role?: RoleGroup,
  access?: AccessData | null,
): readonly QuickAction[] => {
  // The server sent quick actions for this user: use exactly those
  if (access && access.quickActions.length > 0) {
    return serverQuickActions(access).slice(0, limit);
  }
  // The first QUICK_ACTIONS widget meant for this role (or for everyone)
  const widget = getDashboardConfig(dashboardId)?.widgets.find(
    w => w.type === 'QUICK_ACTIONS' && (!role || roleAllowed(w.roles, role)),
  );
  if (widget?.type !== 'QUICK_ACTIONS') {
    return [];
  }
  return widget.settings.actions.slice(0, limit);
};

export const hasDashboard = (key: string) => getDashboardConfig(key) !== undefined;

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
  } else {
    if (__DEV__) {
      console.warn(`[dashboard] Unknown dashboard "${key}". Showing fallback.`);
    }
    component = loadUnknownDashboard();
  }

  cache.set(key, component);
  return component;
};
