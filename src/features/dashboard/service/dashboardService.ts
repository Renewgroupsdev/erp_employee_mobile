import { apiGet, ENDPOINTS } from '../../../core/api';
import { DashboardData } from '../model/dashboard.types';
import { MOCK_DASHBOARD } from '../model/dashboardMock';
import { RoleGroup } from '../model/roles';

/**
 * DASHBOARD DATA LAYER (all roles).  Contract: docs/API_COMPLETE_GUIDE.md -> "Dashboard".
 * The server picks the role from the token and returns that role's numbers
 * (admin = company, manager = own branch, hr = people, telecaller = own calls, staff = own day).
 * The app still decides which widgets to draw (configs/mainDashboard.ts).
 *
 * true  = MOCK_DASHBOARD (model/dashboardMock.ts)
 * false = real API
 */
const USE_MOCK = true;

export type DashboardResponse = DashboardData & { role: RoleGroup };

export const DashboardService = {
  async get(role: RoleGroup, signal?: AbortSignal): Promise<DashboardResponse> {
    if (USE_MOCK) {
      return { ...MOCK_DASHBOARD, role };
    }
    return apiGet<DashboardResponse>(ENDPOINTS.DASHBOARD, { signal });
  },
};
