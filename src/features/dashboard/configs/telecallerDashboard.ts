import { TELECALLER_STATS_SOURCE } from '../../telecaller/service/telecallerService';
import { pickQuickActions } from '../registry/quickActions';
import { DashboardConfig } from '../types/DashboardTypes';

/**
 * Telecaller dashboard:
 *   header (profile + call status Online / Offline)  ->  "My day" (small count tiles)
 *   ->  "Quick actions" (2 per row, icon + label + chevron)
 * The numbers come from the telecallerStats source (sample data until the endpoint is confirmed).
 * Taps open a "coming soon" message until the Leads / Follow-ups / Appointments / Call center
 * screens exist; then point each target at its tab or route.
 */
export const telecallerDashboard: DashboardConfig = {
  id: 'telecaller',
  title: 'Telecaller Dashboard',
  widgets: [
    {
      key: 'profileSummary',
      type: 'PROFILE_SUMMARY',
      placement: 'header',
      requires: ['profile.view'],
    },
    {
      key: 'callStatus',
      type: 'CALL_STATUS',
      placement: 'header',
      requires: ['dashboard.view'],
      source: TELECALLER_STATS_SOURCE,
    },
    {
      key: 'myDayHeader',
      type: 'SECTION_HEADER',
      placement: 'scroll',
      requires: ['dashboard.view'],
      settings: { title: 'My day', chip: 'Today' },
    },
    {
      key: 'myDay',
      type: 'TELECALLER_OVERVIEW',
      placement: 'scroll',
      requires: ['dashboard.view'],
      source: TELECALLER_STATS_SOURCE,
      settings: { group: 'day' },
    },
    // Not drawn on the dashboard (no tiles): it only feeds the bottom bar's Quick button.
    {
      key: 'quickActions',
      type: 'QUICK_ACTIONS',
      placement: 'hidden',
      requires: ['dashboard.view'],
      settings: {
        // Telecaller: only the call-work actions. (From the shared catalog; even if more are
        // listed here, an action the role has no permission for stays hidden.)
        actions: pickQuickActions(['leads', 'followUps', 'appointments', 'callCenter']),
      },
    },

    // My work: the employee's own numbers
    {
      key: 'myWorkHeader',
      type: 'SECTION_HEADER',
      placement: 'scroll',
      requires: ['dashboard.view'],
      settings: { title: 'My work' },
    },
    {
      key: 'myWork',
      type: 'TELECALLER_OVERVIEW',
      placement: 'scroll',
      requires: ['dashboard.view'],
      source: TELECALLER_STATS_SOURCE,
      settings: { group: 'work' },
    },

    // Added tasks: first 2 + View all (the full list screen comes later)
    {
      key: 'tasksHeader',
      type: 'SECTION_HEADER',
      placement: 'scroll',
      requires: ['dashboard.view'],
      settings: { title: 'Added tasks' },
    },
    {
      key: 'tasks',
      type: 'TASK_LIST',
      placement: 'scroll',
      requires: ['dashboard.view'],
      source: TELECALLER_STATS_SOURCE,
      settings: { maxItems: 2 },
    },
  ],
};
