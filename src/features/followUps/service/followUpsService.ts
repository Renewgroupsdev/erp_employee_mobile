import { apiGet, apiList, apiPost, ENDPOINTS, FilterOption, ListQuery, Pagination } from '../../../core/api';
import {
  CallNote,
  FollowUp,
  FollowUpDetail,
  FollowUpOptions,
  FollowUpState,
  FollowUpStats,
} from '../model/followUps.types';

/** FOLLOW-UPS DATA LAYER (real API only): the screens only call FollowUpsService. */

/** Keys arrive camelCased from core/api (apiList / apiGet convert them) */
interface RawFollowUp {
  id: string | number;
  leadId: string | number;
  name?: string | null;
  phone?: string | null;
  source?: string | null;
  serviceCategory?: string | null;
  branch?: string | null;
  telecaller?: string | null;
  type: FollowUp['type'];
  state: FollowUp['state'];
  count?: number | null;
  date?: string | null;
}

interface RawDetail extends RawFollowUp {
  leadStatus?: string | null;
  gender?: FollowUpDetail['gender'] | null;
  serviceRequest?: string | null;
  notes?: { id: string | number; author?: string | null; at: string; text: string }[] | null;
}

const toFollowUp = (a: RawFollowUp): FollowUp => ({
  id: String(a.id),
  leadId: String(a.leadId),
  name: a.name ?? '',
  phone: a.phone ?? '',
  source: a.source ?? '',
  serviceCategory: a.serviceCategory ?? '',
  branch: a.branch ?? '',
  telecaller: a.telecaller ?? '',
  type: a.type,
  state: a.state,
  count: a.count ?? 0,
  date: a.date ?? undefined,
});

const toDetail = (a: RawDetail): FollowUpDetail => ({
  ...toFollowUp(a),
  leadStatus: a.leadStatus ?? '',
  gender: a.gender ?? undefined,
  serviceRequest: a.serviceRequest ?? undefined,
  notes: (a.notes ?? []).map(n => ({ id: String(n.id), author: n.author ?? '', at: n.at, text: n.text })),
});

const names = (opts?: FilterOption[]) =>
  (opts ?? []).filter(o => o.value && o.value !== 'all').map(o => o.label || o.value);

export interface FollowUpPage {
  items: FollowUp[];
  pagination: Pagination;
  options: FollowUpOptions;
}

export const FollowUpsService = {
  /** One page; the server applies search / filters / paging. Dropdown options come with the list. */
  async list(query: ListQuery, signal?: AbortSignal): Promise<FollowUpPage> {
    const page = await apiList<RawFollowUp>(ENDPOINTS.FOLLOW_UPS, query, { signal });
    const filter = (key: string) => names(page.filters?.find(f => f.key === key)?.options);
    return {
      items: page.items.map(toFollowUp),
      pagination: page.pagination,
      options: { sources: filter('source'), branches: filter('branch'), telecallers: filter('telecaller') },
    };
  },

  async stats(signal?: AbortSignal): Promise<FollowUpStats> {
    const s = await apiGet<Record<string, number | null>>(ENDPOINTS.FOLLOW_UP_STATS, { signal });
    return {
      totalLeads: s.totalLeads ?? 0,
      total: s.total ?? 0,
      dueToday: s.dueToday ?? 0,
      completed: s.completed ?? 0,
      appointments: s.appointments ?? 0,
    };
  },

  async get(id: string, signal?: AbortSignal): Promise<FollowUpDetail> {
    return toDetail(await apiGet<RawDetail>(ENDPOINTS.followUp(id), { signal }));
  },

  /** Adds a call note; the server answers the updated follow-up with all notes */
  async addNote(
    id: string,
    body: { text: string; state?: FollowUpState; nextDate?: string | null },
  ): Promise<FollowUpDetail> {
    const item = await apiPost<RawDetail>(ENDPOINTS.followUpNotes(id), {
      text: body.text,
      state: body.state,
      next_date: body.nextDate ?? null,
    });
    return toDetail(item);
  },
};

export type { CallNote };
