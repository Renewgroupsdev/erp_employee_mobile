import { DASHBOARD_STATS_SOURCE } from '../registry/dataSources';
import { ALL_QUICK_ACTIONS } from '../registry/quickActions';
import { DashboardConfig } from '../types/DashboardTypes';

/** THE dashboard, described as data. Every user gets this one. */
export const mainDashboard: DashboardConfig = {
  id: 'main',
  title: 'Dashboard',
  widgets: [
    {
      key: 'profileSummary',
      type: 'PROFILE_SUMMARY',
      placement: 'header',
    },
    {
      key: 'sectionHeader',
      type: 'SECTION_HEADER',
      placement: 'fixed',
      settings: { title: 'Branch details', chip: 'Today' },
    },
    {
      key: 'approvals',
      type: 'APPROVALS_BANNER',
      placement: 'fixed',
    },
    {
      key: 'dashboardStats',
      type: 'BRANCH_INSIGHTS',
      placement: 'scroll',
      source: DASHBOARD_STATS_SOURCE,
    },

    // Quick actions: fed by the shared
    // catalog (registry/quickActions.ts).
    // Not drawn on the dashboard (no tiles): it only feeds the bottom bar's Quick button.
    {
      key: 'quickActions',
      type: 'QUICK_ACTIONS',
      placement: 'hidden',
      // Every action of the shared catalog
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
      settings: { title: 'Revenue and growth overview' },
    },
    {
      key: 'revenueOverview',
      type: 'REVENUE_OVERVIEW',
      placement: 'scroll',
      source: DASHBOARD_STATS_SOURCE,
    },

    // Lead sources: donut + ranked list
    {
      key: 'leadSources',
      type: 'LEAD_SOURCES',
      placement: 'scroll',
      source: DASHBOARD_STATS_SOURCE,
    },

    // Walk-in customers today
    {
      key: 'walkIns',
      type: 'WALKIN_SUMMARY',
      placement: 'scroll',
      source: DASHBOARD_STATS_SOURCE,
    },

    // Call Center (hidden when the API sends no call center data)
    {
      key: 'callCenter',
      type: 'CALL_CENTER',
      placement: 'scroll',
      source: DASHBOARD_STATS_SOURCE,
    },

    // Stock Alerts + Running low + Expiring soon (every part hidden when its data is missing)
    {
      key: 'stockAlerts',
      type: 'STOCK_ALERTS',
      placement: 'scroll',
      source: DASHBOARD_STATS_SOURCE,
    },

    {
      key: 'branchSheets',
      type: 'BRANCH_SHEETS',
      placement: 'overlay',
    },
  ],
};
