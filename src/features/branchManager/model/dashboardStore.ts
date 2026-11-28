import { ADMIN_STATS_SOURCE } from '../../admin/service/adminService';
import { useSourceState } from '../../dashboard/model/sourceStore';
import {
  BRANCH_MANAGER_STATS_SOURCE,
  BranchDashboardData,
} from '../service/dashboardService';

/**
 * The branch dashboard numbers, read from the shared dashboard source store.
 * (SectionDetailScreen uses this; the dashboard itself loads the source.)
 */
export const useDashboardStore = () => {
  const manager = useSourceState<BranchDashboardData>(BRANCH_MANAGER_STATS_SOURCE);
  const admin = useSourceState<BranchDashboardData>(ADMIN_STATS_SOURCE);
  // Admin shares the Branch Manager screens; whichever dashboard is loaded provides the numbers
  const { data, loading, error } = manager.data || !admin.data ? manager : admin;
  return {
    stats: data?.stats ?? null,
    pendingApprovals: data?.pendingApprovals ?? 0,
    unreadNotifications: data?.unreadNotifications ?? 0,
    loading,
    error,
  };
};
