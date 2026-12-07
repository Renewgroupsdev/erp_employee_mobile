import { apiDelete, apiGet, apiList, ENDPOINTS, ListQuery, mockPage, Page, showDates } from '../../../core/api';
import { Franchise, FranchiseStore } from '../model/franchise';

/**
 * FRANCHISE DATA LAYER (role: admin).  Contract: docs/API_COMPLETE_GUIDE.md -> "Franchise".
 * true  = the sample list in model/franchise.ts (screens keep working as today)
 * false = real API
 */
const USE_MOCK = true;

const DATES: (keyof Franchise)[] = ['effectiveFrom', 'agreementStart', 'agreementEnd'];
const show = (f: Franchise) => showDates(f, DATES);

export const FranchiseService = {
  async list(query?: ListQuery, signal?: AbortSignal): Promise<Page<Franchise>> {
    if (USE_MOCK) {
      return mockPage(FranchiseStore.all(), query, f => `${f.name} ${f.code} ${f.city} ${f.ownerName}`);
    }
    return apiList<Franchise>(ENDPOINTS.FRANCHISES, query, { signal, map: show });
  },

  async get(id: string, signal?: AbortSignal): Promise<Franchise | undefined> {
    if (USE_MOCK) {
      return FranchiseStore.get(id);
    }
    return apiGet<Franchise>(ENDPOINTS.franchise(id), { signal, map: show });
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCK) {
      FranchiseStore.remove(id);
      return;
    }
    await apiDelete(ENDPOINTS.franchise(id));
  },
};
