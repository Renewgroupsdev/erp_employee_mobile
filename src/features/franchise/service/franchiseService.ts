import { apiDelete, apiGet, apiList, ENDPOINTS, ListQuery, Page, showDates } from '../../../core/api';
import { Franchise } from '../model/franchise';

/** FRANCHISE DATA LAYER (role: admin). Contract: docs/API_COMPLETE_GUIDE.md -> "Franchise". */
const DATES: (keyof Franchise)[] = ['effectiveFrom', 'agreementStart', 'agreementEnd'];
const show = (f: Franchise) => showDates(f, DATES);

export const FranchiseService = {
  async list(query?: ListQuery, signal?: AbortSignal): Promise<Page<Franchise>> {
    return apiList<Franchise>(ENDPOINTS.FRANCHISES, query, { signal, map: show });
  },

  async get(id: string, signal?: AbortSignal): Promise<Franchise | undefined> {
    return apiGet<Franchise>(ENDPOINTS.franchise(id), { signal, map: show });
  },

  async remove(id: string): Promise<void> {
    await apiDelete(ENDPOINTS.franchise(id));
  },
};
