import { apiDelete, apiGet, apiList, apiPost, apiPut, ENDPOINTS, FilterOption, ListQuery, Pagination, StatItem } from '../../../core/api';
import { Lead, LeadFilters, LeadForm, LeadOptions, LeadStats } from '../model/leads.types';

/**
 * LEADS DATA LAYER: always the real API (docs/API_COMPLETE_GUIDE.md, C7).
 * apiList / apiGet / apiPost / apiPut already convert snake_case <-> camelCase.
 */

/** One lead as it comes back after camelizeKeys */
interface ApiLead {
  id: string | number;
  name?: string | null;
  phone?: string | null;
  pincode?: string | null;
  source?: string | null;
  gender?: Lead['gender'] | null;
  serviceCategory?: string | null;
  serviceRequest?: string | null;
  status?: Lead['status'] | null;
  belongsTo?: Lead['belongsTo'] | null;
  branch?: string | null;
  telecaller?: string | null;
  address?: string | null;
  reason?: string | null;
  createdAt?: string | null;
  nextFollowUp?: string | null;
  contacted?: boolean | null;
  actions?: string[] | null;
}

const fromApi = (a: ApiLead): Lead => {
  const status = a.status ?? 'new';
  return {
    id: String(a.id),
    name: a.name ?? '',
    phone: a.phone ?? '',
    pincode: a.pincode ?? undefined,
    source: a.source ?? '',
    gender: a.gender ?? undefined,
    serviceCategory: a.serviceCategory ?? '',
    serviceRequest: a.serviceRequest ?? undefined,
    status,
    belongsTo: a.belongsTo ?? 'branch',
    branch: a.branch ?? '',
    telecaller: a.telecaller ?? '',
    address: a.address ?? undefined,
    reason: a.reason ?? undefined,
    createdAt: a.createdAt ?? '',
    nextFollowUp: a.nextFollowUp ?? undefined,
    contacted: a.contacted ?? status !== 'new',
    // No actions list (e.g. create / form answers) = allowed
    canEdit: a.actions ? a.actions.includes('edit') : true,
    canDelete: a.actions ? a.actions.includes('delete') : true,
  };
};

/** Body for POST / PUT (the api helpers turn the keys into snake_case) */
const toApi = (f: LeadForm) => ({
  name: f.name.trim(),
  phone: f.phone,
  pincode: f.pincode || null,
  source: f.source || null,
  gender: f.gender || null,
  serviceCategory: f.serviceCategory || null,
  status: f.status,
  belongsTo: f.belongsTo,
  branch: f.branch || null,
  telecaller: f.telecaller || null,
  address: f.address.trim() || null,
  reason: f.reason.trim() || null,
});

export interface LeadsPage {
  items: Lead[];
  pagination: Pagination;
  /** Stat cards served with the list (data.stats) */
  stats: StatItem[];
  /** Dropdown lists served with the list (data.filters) */
  options: LeadOptions;
  /** Status chips with counts (data.filters[status]) */
  statusOptions: FilterOption[];
}

const names = (opts?: FilterOption[]) =>
  (opts ?? []).filter(o => o.value && o.value !== 'all').map(o => o.label || o.value);

export interface LeadsQuery {
  page?: number;
  perPage?: number;
  filters?: LeadFilters;
}

export const LeadsService = {
  /** One server page (search / source / branch / telecaller / date are applied by the server) */
  async listPage(q: LeadsQuery = {}, signal?: AbortSignal): Promise<LeadsPage> {
    const f = q.filters;
    const query: ListQuery = {
      page: q.page ?? 1,
      perPage: q.perPage ?? 20,
      search: f?.query.trim() || undefined,
      status: f?.status || undefined,
      source: f?.source || undefined,
      branch: f?.branch || undefined,
      telecaller: f?.telecaller || undefined,
      date: f?.date,
    };
    const res = await apiList<ApiLead>(ENDPOINTS.LEADS, query, { signal });
    const opt = (key: string) => res.filters?.find(x => x.key === key)?.options;
    return {
      items: res.items.map(fromApi),
      pagination: res.pagination,
      stats: res.stats ?? [],
      options: {
        sources: names(opt('source')),
        services: [],
        branches: names(opt('branch')),
        telecallers: names(opt('telecaller')),
      },
      statusOptions: opt('status') ?? [],
    };
  },

  /** First 100 leads (used by other features that only need to look leads up) */
  async list(signal?: AbortSignal): Promise<Lead[]> {
    const res = await LeadsService.listPage({ perPage: 100 }, signal);
    return res.items;
  },

  async stats(signal?: AbortSignal): Promise<LeadStats> {
    const s = await apiGet<Partial<LeadStats>>(ENDPOINTS.LEAD_STATS, { signal });
    return {
      total: s.total ?? 0,
      followUpsToday: s.followUpsToday ?? 0,
      overdue: s.overdue ?? 0,
      notContacted: s.notContacted ?? 0,
      conversionRate: s.conversionRate ?? 0,
    };
  },

  async options(signal?: AbortSignal): Promise<LeadOptions> {
    const o = await apiGet<Partial<LeadOptions>>(ENDPOINTS.LEAD_OPTIONS, { signal });
    return {
      sources: o.sources ?? [],
      services: o.services ?? [],
      branches: o.branches ?? [],
      telecallers: o.telecallers ?? [],
    };
  },

  /** GET leads/form?id= : the saved values of one lead, for the edit screen */
  async get(id: string, signal?: AbortSignal): Promise<Lead> {
    const res = await apiGet<{ values?: ApiLead }>(ENDPOINTS.LEAD_FORM, { params: { id }, signal });
    if (!res.values) {
      throw new Error('Lead not found.');
    }
    return fromApi(res.values);
  },

  async create(form: LeadForm): Promise<Lead> {
    return fromApi(await apiPost<ApiLead>(ENDPOINTS.LEADS, toApi(form)));
  },

  async update(id: string, form: LeadForm): Promise<Lead> {
    return fromApi(await apiPut<ApiLead>(ENDPOINTS.lead(id), toApi(form)));
  },

  async remove(id: string): Promise<void> {
    await apiDelete(ENDPOINTS.lead(id));
  },
};
