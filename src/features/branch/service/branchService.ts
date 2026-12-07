import { apiDelete, apiGet, apiList, ENDPOINTS, ListQuery, mockPage, Page, showDates } from '../../../core/api';
import { Branch, BranchStore } from '../model/branch';

/**
 * BRANCH DATA LAYER (roles: admin = all branches + delete, manager = own branch).
 * Contract: docs/API_COMPLETE_GUIDE.md -> "Branch".
 * true  = the sample list in model/branch.ts (screens keep working as today)
 * false = real API
 */
const USE_MOCK = true;

const show = (b: Branch) => showDates(b, ['opened']);

export const BranchService = {
  async list(query?: ListQuery, signal?: AbortSignal): Promise<Page<Branch>> {
    if (USE_MOCK) {
      return mockPage(BranchStore.all(), query, b => `${b.name} ${b.code} ${b.city} ${b.head}`);
    }
    return apiList<Branch>(ENDPOINTS.BRANCHES, query, { signal, map: show });
  },

  async get(id: string, signal?: AbortSignal): Promise<Branch | undefined> {
    if (USE_MOCK) {
      return BranchStore.get(id);
    }
    return apiGet<Branch>(ENDPOINTS.branch(id), { signal, map: show });
  },

  /** admin only: a manager gets 403 */
  async remove(id: string): Promise<void> {
    if (USE_MOCK) {
      BranchStore.remove(id);
      return;
    }
    await apiDelete(ENDPOINTS.branch(id));
  },
};
