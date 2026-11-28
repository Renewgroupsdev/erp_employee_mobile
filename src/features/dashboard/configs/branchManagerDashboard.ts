import { BRANCH_MANAGER_STATS_SOURCE } from '../../branchManager/service/dashboardService';
import { ALL_QUICK_ACTIONS } from '../registry/quickActions';
import { DashboardConfig } from '../types/DashboardTypes';

/** Branch Manager dashboard: same layout and data as before, now described as data */
export const branchManagerDashboard: DashboardConfig = {
  id: 'branchManager',
  title: 'Branch Manager Dashboard',
  widgets: [
    {
      key: 'profileSummary',
      type: 'PROFILE_SUMMARY',
      placement: 'header',
      requires: ['profile.view'],
    },
    {
      key: 'sectionHeader',
      type: 'SECTION_HEADER',
      placement: 'fixed',
      requires: ['dashboard.view'],
      settings: { title: 'Branch details', chip: 'Today' },
    },
    {
      key: 'approvals',
      type: 'APPROVALS_BANNER',
      placement: 'fixed',
      requires: ['approvals.view'],
    },
    {
      key: 'dashboardStats',
      type: 'BRANCH_INSIGHTS',
      placement: 'scroll',
      requires: ['dashboard.view'],
      source: BRANCH_MANAGER_STATS_SOURCE,
    },

    // Quick actions: the same widget and design as the telecaller dashboard, fed by the shared
    // catalog (registry/quickActions.ts). Each action needs its own permission.
    // Not drawn on the dashboard (no tiles): it only feeds the bottom bar's Quick button.
    {
      key: 'quickActions',
      type: 'QUICK_ACTIONS',
      placement: 'hidden',
      requires: ['dashboard.view'],
      // The manager sees EVERY action of the shared catalog it has permission for
      // (a new catalog action shows up here automatically).
      // scrollable: the full list sits in its own fixed-height panel that scrolls.
      // 232 = exactly 3 rows of 2 tiles: Leads ... Branch show first; scroll down for
      // Approvals, Attendance, Notifications, My profile (catalog order).
      settings: { actions: ALL_QUICK_ACTIONS },
    },

    // Revenue and growth overview: chart (Income / Expense) + key insight + four stat cards
    {
      key: 'revenueHeader',
      type: 'SECTION_HEADER',
      placement: 'scroll',
      requires: ['dashboard.view'],
      settings: { title: 'Revenue and growth overview' },
    },
    {
      key: 'revenueOverview',
      type: 'REVENUE_OVERVIEW',
      placement: 'scroll',
      requires: ['dashboard.view'],
      source: BRANCH_MANAGER_STATS_SOURCE,
    },

    // Lead sources: donut + ranked list
    {
      key: 'leadSources',
      type: 'LEAD_SOURCES',
      placement: 'scroll',
      requires: ['dashboard.view'],
      source: BRANCH_MANAGER_STATS_SOURCE,
    },

    // Walk-in customers today
    {
      key: 'walkIns',
      type: 'WALKIN_SUMMARY',
      placement: 'scroll',
      requires: ['dashboard.view'],
      source: BRANCH_MANAGER_STATS_SOURCE,
    },

    // Call Center (hidden when the API sends no call center data)
    {
      key: 'callCenter',
      type: 'CALL_CENTER',
      placement: 'scroll',
      requires: ['dashboard.view'],
      source: BRANCH_MANAGER_STATS_SOURCE,
    },

    // Stock Alerts + Running low + Expiring soon (every part hidden when its data is missing)
    {
      key: 'stockAlerts',
      type: 'STOCK_ALERTS',
      placement: 'scroll',
      requires: ['dashboard.view'],
      source: BRANCH_MANAGER_STATS_SOURCE,
    },

    {
      key: 'branchSheets',
      type: 'BRANCH_SHEETS',
      placement: 'overlay',
      requires: ['profile.view'],
    },
  ],
};
