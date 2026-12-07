import { MOCK_DASHBOARD } from '../model/dashboardMock';

/** Key of the one dashboard data source */
export const DASHBOARD_STATS_SOURCE = 'dashboardStats';

/**
 * DASHBOARD DATA SOURCES
 * A widget names a source key; this table says how that source loads.
 * No API is connected yet: the source returns sample numbers (model/dashboardMock.ts). To connect the server, make `load` call
 * your endpoint and map the response to DashboardData (features/dashboard/model/dashboard.types.ts).
 */
export interface DashboardDataSource {
  load: (signal?: AbortSignal) => Promise<unknown>;
}


export const DASHBOARD_SOURCES: Record<string, DashboardDataSource> = {
  [DASHBOARD_STATS_SOURCE]: { load: async () => MOCK_DASHBOARD },
};

export const getDataSource = (key: string): DashboardDataSource | undefined =>
  Object.prototype.hasOwnProperty.call(DASHBOARD_SOURCES, key) ? DASHBOARD_SOURCES[key] : undefined;
