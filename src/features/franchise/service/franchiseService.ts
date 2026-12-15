import { apiDelete, apiGet, apiList, ENDPOINTS, ListQuery, Page, showDates } from '../../../core/api';
import { Franchise, FranchiseStatus } from '../model/franchise';

/** FRANCHISE DATA LAYER (role: admin). Contract: docs/API_COMPLETE_GUIDE.md -> "Franchise". */
const DATES: (keyof Franchise)[] = ['effectiveFrom', 'agreementStart', 'agreementEnd'];

const str = (v: unknown) => (v == null ? '' : String(v));
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const STATUS: Record<string, FranchiseStatus> = { active: 'Active', pending: 'Pending', inactive: 'Inactive' };

/** Fills every field, so a missing / null value from the server can never crash the screens */
const safe = (r: Partial<Record<keyof Franchise, unknown>>): Franchise => ({
  id: str(r.id),
  code: str(r.code),
  name: str(r.name) || 'Franchise',
  ownerCompany: str(r.ownerCompany),
  ownerName: str(r.ownerName),
  city: str(r.city),
  state: str(r.state),
  status: STATUS[str(r.status).toLowerCase()] ?? 'Pending',
  totalSales: num(r.totalSales),
  renewShare: num(r.renewShare),
  franchiseSharePct: num(r.franchiseSharePct),
  companySharePct: num(r.companySharePct),
  effectiveFrom: str(r.effectiveFrom),
  agreementStart: str(r.agreementStart),
  agreementEnd: str(r.agreementEnd),
  phone: str(r.phone),
  email: str(r.email),
  gst: str(r.gst),
  employees: num(r.employees),
});

const show = (f: Franchise) => showDates(safe(f), DATES);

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
