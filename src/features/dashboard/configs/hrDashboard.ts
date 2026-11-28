import { TELECALLER_STATS_SOURCE } from '../../telecaller/service/telecallerService';
import { DashboardConfig } from '../types/DashboardTypes';

/**
 * HR dashboard: only the telecaller dashboard's "My work" design.
 *   header (profile)  ->  "My work" (count tiles, 2 per row)
 * Same widgets and data source as the telecaller's "My work" section (sample data until the
 * HR endpoint exists: point `source` at an HR source then). No quick actions, so the bottom
 * bar shows no Quick button.
 */
export const hrDashboard: DashboardConfig = {
  id: 'hr',
  title: 'HR Dashboard',
  widgets: [
    {
      key: 'profileSummary',
      type: 'PROFILE_SUMMARY',
      placement: 'header',
      requires: ['profile.view'],
    },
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
  ],
};
