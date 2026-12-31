import { DASHBOARD_STATS_SOURCE } from '../registry/dataSources';
import { pickQuickActions } from '../registry/quickActions';
import { DashboardConfig } from '../types/DashboardTypes';

/**
 * THE dashboard, described as data. Every role gets this ONE config;
 * a widget with `roles` shows only for those role groups (model/roles.ts).
 *
 *   admin       company-wide: approvals, KPIs, team, revenue, branches
 *   manager     branch: approvals, KPIs, team, walk-ins, calls, stock
 *   hr          HR desk: leave approvals, HR queues, team attendance
 *   telecaller  my calls, follow-ups, leads
 *   staff       my day, appointments, customers
 *
 * To add a role-specific block: add a widget with `roles`. Nothing else.
 */
export const mainDashboard: DashboardConfig = {
  id: 'main',
  title: 'Dashboard',
  widgets: [
    { key: 'profileSummary', type: 'PROFILE_SUMMARY', placement: 'header' },

    /* ---- Title row (changes with the role) ---- */
    { key: 'titleAdmin', type: 'SECTION_HEADER', placement: 'fixed', roles: ['admin'], settings: { title: 'Company overview', chip: 'Today' } },
    { key: 'titleManager', type: 'SECTION_HEADER', placement: 'fixed', roles: ['manager'], settings: { title: 'Branch details', chip: 'Today' } },
    { key: 'titleHr', type: 'SECTION_HEADER', placement: 'fixed', roles: ['hr'], settings: { title: 'HR desk', chip: 'Today' } },
    { key: 'titleTele', type: 'SECTION_HEADER', placement: 'fixed', roles: ['telecaller'], settings: { title: 'My calls & leads', chip: 'Today' } },
    { key: 'titleStaff', type: 'SECTION_HEADER', placement: 'fixed', roles: ['staff'], settings: { title: 'Today at work', chip: 'Today' } },

    /* ---- 1. Approvals first (roles that can approve) ---- */
    { key: 'approvalHub', type: 'APPROVAL_HUB', placement: 'scroll', roles: ['admin', 'manager', 'hr'] },

    /* ---- 2. My day (everyone) ---- */
    { key: 'myDay', type: 'MY_DAY', placement: 'scroll' },

    /* ---- 3. The numbers this role needs ---- */
    { key: 'kpiAdmin', type: 'KPI_STRIP', placement: 'scroll', roles: ['admin'], settings: { title: 'Key numbers', subtitle: 'All branches' } },
    { key: 'kpiManager', type: 'KPI_STRIP', placement: 'scroll', roles: ['manager'], settings: { title: 'Key numbers', subtitle: 'Your branch today' } },
    { key: 'kpiHr', type: 'KPI_STRIP', placement: 'scroll', roles: ['hr'], settings: { title: 'HR numbers', subtitle: 'People, payroll and hiring' } },
    { key: 'kpiTele', type: 'KPI_STRIP', placement: 'scroll', roles: ['telecaller'], settings: { title: 'My numbers', subtitle: 'Calls and follow-ups' } },
    { key: 'kpiStaff', type: 'KPI_STRIP', placement: 'scroll', roles: ['staff'], settings: { title: 'My numbers', subtitle: 'This week' } },

    /* ---- 4. Team ---- */
    { key: 'teamAttendance', type: 'TEAM_ATTENDANCE', placement: 'scroll', roles: ['admin', 'manager', 'hr'] },

    /* ---- 5. Business detail ---- */
    { key: 'dashboardStats', type: 'BRANCH_INSIGHTS', placement: 'scroll', roles: ['admin', 'manager'], source: DASHBOARD_STATS_SOURCE },
    { key: 'revenueHeader', type: 'SECTION_HEADER', placement: 'scroll', roles: ['admin', 'manager'], settings: { title: 'Revenue and growth overview' } },
    { key: 'revenueOverview', type: 'REVENUE_OVERVIEW', placement: 'scroll', roles: ['admin', 'manager'], source: DASHBOARD_STATS_SOURCE },
    { key: 'leadSources', type: 'LEAD_SOURCES', placement: 'scroll', roles: ['admin', 'manager', 'telecaller'], source: DASHBOARD_STATS_SOURCE },
    { key: 'walkIns', type: 'WALKIN_SUMMARY', placement: 'scroll', roles: ['admin', 'manager', 'staff'], source: DASHBOARD_STATS_SOURCE },
    { key: 'callCenter', type: 'CALL_CENTER', placement: 'scroll', roles: ['admin', 'manager', 'telecaller'], source: DASHBOARD_STATS_SOURCE },
    { key: 'stockAlerts', type: 'STOCK_ALERTS', placement: 'scroll', roles: ['admin', 'manager'], source: DASHBOARD_STATS_SOURCE },

    /* ---- Quick actions: not drawn on the dashboard, they feed the bottom bar's Quick button ---- */
    {
      key: 'quickAdmin', type: 'QUICK_ACTIONS', placement: 'hidden', roles: ['admin'],
      settings: { actions: pickQuickActions(['approvals', 'hr', 'branch', 'franchise', 'leads', 'callCenter', 'attendance', 'notifications', 'profile']) },
    },
    {
      key: 'quickManager', type: 'QUICK_ACTIONS', placement: 'hidden', roles: ['manager'],
      settings: { actions: pickQuickActions(['approvals', 'appointments', 'customers', 'leads', 'followUps', 'callCenter', 'attendance', 'notifications', 'profile']) },
    },
    {
      key: 'quickHr', type: 'QUICK_ACTIONS', placement: 'hidden', roles: ['hr'],
      settings: { actions: pickQuickActions(['approvals', 'hr', 'attendance', 'notifications', 'profile']) },
    },
    {
      key: 'quickTele', type: 'QUICK_ACTIONS', placement: 'hidden', roles: ['telecaller'],
      settings: { actions: pickQuickActions(['callCenter', 'leads', 'followUps', 'attendance', 'notifications', 'profile']) },
    },
    {
      key: 'quickStaff', type: 'QUICK_ACTIONS', placement: 'hidden', roles: ['staff'],
      settings: { actions: pickQuickActions(['appointments', 'customers', 'attendance', 'notifications', 'profile']) },
    },

    { key: 'branchSheets', type: 'BRANCH_SHEETS', placement: 'overlay' },
  ],
};
