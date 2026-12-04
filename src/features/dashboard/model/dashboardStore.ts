import { DASHBOARD_STATS_SOURCE } from '../registry/dataSources';
import { useSourceState } from './sourceStore';
import { DashboardData } from './dashboard.types';

/**
 * The dashboard numbers, read from the shared dashboard source store.
 * (SectionDetailScreen uses this; the dashboard itself loads the source.)
 */
export const useDashboardStore = () => {
  const { data, loading, error } = useSourceState<DashboardData>(DASHBOARD_STATS_SOURCE);
  return {
    stats: data?.stats ?? null,
    pendingApprovals: data?.pendingApprovals ?? 0,
    unreadNotifications: data?.unreadNotifications ?? 0,
    loading,
    error,
  };
};
