import { ADMIN_STATS_SOURCE } from '../../admin/service/adminService';
import { BRANCH_MANAGER_STATS_SOURCE } from '../../branchManager/service/dashboardService';
import { DashboardConfig } from '../types/DashboardTypes';
import { branchManagerDashboard } from './branchManagerDashboard';

/**
 * Admin dashboard: the SAME design as the Branch Manager dashboard (every widget, same order,
 * same quick actions). Only the numbers differ: they come from the Admin source, which is MOCK
 * data for now (features/admin/service/adminService.ts).
 * Edit this file to add, remove or reorder widgets for Admin without touching the Branch Manager.
 */
export const adminDashboard: DashboardConfig = {
  ...branchManagerDashboard,
  id: 'admin',
  title: 'Admin Dashboard',
  widgets: branchManagerDashboard.widgets.map(widget =>
    'source' in widget && widget.source === BRANCH_MANAGER_STATS_SOURCE
      ? { ...widget, source: ADMIN_STATS_SOURCE }
      : widget,
  ) as DashboardConfig['widgets'],
};
