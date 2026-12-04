import { DashboardData } from '../model/dashboard.types';

/** Key of the one dashboard data source */
export const DASHBOARD_STATS_SOURCE = 'dashboardStats';

/**
 * DASHBOARD DATA SOURCES
 * A widget names a source key; this table says how that source loads.
 * No API is connected yet: the source returns empty numbers, so every card shows "-"
 * and every chart shows its empty state. To connect the server, make `load` call
 * your endpoint and map the response to DashboardData (features/dashboard/model/dashboard.types.ts).
 */
export interface DashboardDataSource {
  load: (signal?: AbortSignal) => Promise<unknown>;
}

const EMPTY_DASHBOARD: DashboardData = {
  stats: {
    staffTotal: 0,
    staffPresent: 0,
    staffOnLeave: 0,
    staffLate: 0,
    walkInsToday: 0,
    walkInsNew: 0,
    walkInsReturning: 0,
    walkInsYesterday: 0,
    billsGenerated: 0,
    billsPending: 0,
    billsCancelled: 0,
    paymentCollected: 0,
    paymentCash: 0,
    paymentCard: 0,
    paymentUpi: 0,
    paymentDue: 0,
  },
  pendingApprovals: 0,
  unreadNotifications: 0,
};

export const DASHBOARD_SOURCES: Record<string, DashboardDataSource> = {
  [DASHBOARD_STATS_SOURCE]: { load: async () => EMPTY_DASHBOARD },
};

export const getDataSource = (key: string): DashboardDataSource | undefined =>
  Object.prototype.hasOwnProperty.call(DASHBOARD_SOURCES, key) ? DASHBOARD_SOURCES[key] : undefined;
