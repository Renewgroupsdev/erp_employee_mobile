import {
  BRANCH_MANAGER_STATS_SOURCE,
  DashboardService,
} from '../../branchManager/service/dashboardService';
import { ADMIN_STATS_SOURCE, AdminService } from '../../admin/service/adminService';
import {
  TELECALLER_STATS_SOURCE,
  TelecallerService,
} from '../../telecaller/service/telecallerService';

/**
 * DASHBOARD DATA SOURCES
 * A widget names a source key; this table says how that source loads.
 * This is where an endpoint is chosen, so a new role with its own endpoint
 * adds one entry here (and a service function) and nothing else.
 *
 * Confirmed today: branch-manager/dashboard (used by the Branch Manager config only).
 * Do not point another role at it unless the backend scopes that endpoint's data to the role.
 */
export interface DashboardDataSource {
  load: (signal?: AbortSignal) => Promise<unknown>;
}

export const DASHBOARD_SOURCES: Record<string, DashboardDataSource> = {
  [BRANCH_MANAGER_STATS_SOURCE]: { load: signal => DashboardService.fetch(signal) },
  // Admin numbers: MOCK data (Branch Manager shape) until an admin endpoint exists
  [ADMIN_STATS_SOURCE]: { load: signal => AdminService.fetchStats(signal) },
  // Telecaller numbers: sample data until its endpoint is confirmed
  [TELECALLER_STATS_SOURCE]: { load: signal => TelecallerService.fetchStats(signal) },
};

export const getDataSource = (key: string): DashboardDataSource | undefined =>
  Object.prototype.hasOwnProperty.call(DASHBOARD_SOURCES, key) ? DASHBOARD_SOURCES[key] : undefined;
