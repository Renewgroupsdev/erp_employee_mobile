import { apiGet, ENDPOINTS } from '../../../core/api';
import { DashboardData } from '../model/dashboard.types';
import { RoleGroup } from '../model/roles';

/**
 * DASHBOARD DATA LAYER (all roles).  Contract: docs/API_COMPLETE_GUIDE.md -> "Dashboard".
 * The server picks the role from the token and returns that role's numbers
 * (admin = company, manager = own branch, hr = people, telecaller = own calls, staff = own day).
 * The app still decides which widgets to draw (configs/mainDashboard.ts).
 *
 */

export type DashboardResponse = DashboardData & { role: RoleGroup };

export const DashboardService = {
  async get(role: RoleGroup, signal?: AbortSignal): Promise<DashboardResponse> {
    return apiGet<DashboardResponse>(ENDPOINTS.DASHBOARD, { signal });
  },
};
