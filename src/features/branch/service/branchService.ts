import { apiDelete, apiGet, apiList, ENDPOINTS, ListQuery, Page, showDates } from '../../../core/api';
import { Branch } from '../model/branch';

/**
 * BRANCH DATA LAYER (roles: admin = all branches + delete, manager = own branch).
 * Contract: docs/API_COMPLETE_GUIDE.md -> "Branch".
 */
const show = (b: Branch) => showDates(b, ['opened']);

export const BranchService = {
  list(query?: ListQuery, signal?: AbortSignal): Promise<Page<Branch>> {
    return apiList<Branch>(ENDPOINTS.BRANCHES, query, { signal, map: show });
  },

  get(id: string, signal?: AbortSignal): Promise<Branch | undefined> {
    return apiGet<Branch>(ENDPOINTS.branch(id), { signal, map: show });
  },

  /** admin only: a manager gets 403 */
  async remove(id: string): Promise<void> {
    await apiDelete(ENDPOINTS.branch(id));
  },
};
