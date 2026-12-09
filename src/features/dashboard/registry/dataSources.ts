import { getRoleGroup } from '../model/roles';
import { DashboardService } from '../service/dashboardService';

/** Key of the one dashboard data source */
export const DASHBOARD_STATS_SOURCE = 'dashboardStats';

/**
 * DASHBOARD DATA SOURCES
 * A widget names a source key; this table says how that source loads.
 * `dashboardStats` loads from DashboardService (GET dashboard).
 */
export interface DashboardDataSource {
  load: (signal?: AbortSignal) => Promise<unknown>;
}


export const DASHBOARD_SOURCES: Record<string, DashboardDataSource> = {
  [DASHBOARD_STATS_SOURCE]: { load: signal => DashboardService.get(getRoleGroup(), signal) },
};

export const getDataSource = (key: string): DashboardDataSource | undefined =>
  Object.prototype.hasOwnProperty.call(DASHBOARD_SOURCES, key) ? DASHBOARD_SOURCES[key] : undefined;
