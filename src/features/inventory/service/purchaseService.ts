import { apiGet, apiList, ENDPOINTS, ListQuery } from '../../../core/api';
import { PurchaseRow, PurchaseTab, PurchaseTone } from '../model/purchase.types';
import { ResourcePage } from '../viewmodel/useResourceList';

/** PURCHASE DATA LAYER: the real API (docs/INVENTORY_API.md, section 4). */
interface ApiRow {
  id: string | number;
  title?: string | null;
  subtitle?: string | null;
  status?: { label?: string; tone?: string } | null;
  chip?: { label?: string; tone?: string } | null;
  facts?: { label?: string; value?: string | number | null }[] | null;
  actions?: { key: string; label?: string; tone?: string; icon?: string | null; screen?: string | null; confirm?: { title?: string; message?: string; reason?: string } | null }[] | null;
}

const TONES: PurchaseTone[] = ['green', 'orange', 'red', 'blue', 'purple', 'gray'];
const tone = (t?: string): PurchaseTone => (TONES.includes(t as PurchaseTone) ? (t as PurchaseTone) : 'gray');
const pill = (p?: { label?: string; tone?: string } | null) => (p?.label ? { label: p.label, tone: tone(p.tone) } : undefined);

const fromApi = (a: ApiRow): PurchaseRow => ({
  id: String(a.id),
  name: a.title ?? '',
  title: a.title ?? '',
  subtitle: a.subtitle ?? '',
  status: pill(a.status),
  chip: pill(a.chip),
  facts: (a.facts ?? []).map(f => ({ label: f.label ?? '', value: f.value == null ? '-' : String(f.value) })),
  actions: (a.actions ?? []).map(x => ({
    key: x.key,
    label: x.label ?? x.key,
    tone: tone(x.tone),
    icon: x.icon ?? undefined,
    screen: x.screen ?? undefined,
    confirm: x.confirm ? { title: x.confirm.title ?? '', message: x.confirm.message ?? '', reason: x.confirm.reason === 'required' || x.confirm.reason === 'optional' ? x.confirm.reason : 'none' } : undefined,
  })),
});

interface ApiTab {
  key: string;
  label?: string;
  icon?: string;
  badge?: number;
  noun?: string;
  searchPlaceholder?: string;
  views?: { key: string; label: string }[];
  action?: { label: string; shortLabel?: string; route: string } | null;
}

export const PurchaseService = {
  /** GET inventory/purchase/tabs : the five tabs (names, counts, toggles) */
  async tabs(signal?: AbortSignal): Promise<PurchaseTab[]> {
    const tabs = (await apiGet<{ tabs: ApiTab[] }>(ENDPOINTS.PURCHASE_TABS, { signal })).tabs.map(t => ({
      key: t.key,
      label: t.label ?? t.key,
      icon: t.icon ?? 'box',
      badge: t.badge ?? 0,
      noun: t.noun ?? 'record',
      searchPlaceholder: t.searchPlaceholder ?? 'Search',
      views: t.views ?? [],
      action: t.action ? { label: t.action.label, shortLabel: t.action.shortLabel ?? t.action.label, route: t.action.route } : null,
    }));
    return tabs;
  },

  /** GET inventory/purchase/{tab}?view=&search=&<filter>= */
  async list(
    tab: string,
    view: string | undefined,
    q: { page: number; perPage: number; search: string; filters: Record<string, string> },
    signal?: AbortSignal,
  ): Promise<ResourcePage<PurchaseRow>> {
    const query: ListQuery = { page: q.page, perPage: q.perPage, search: q.search || undefined, view };
    Object.entries(q.filters).forEach(([k, v]) => {
      if (v) {
        query[k] = v;
      }
    });
    const res = await apiList<ApiRow>(ENDPOINTS.purchase(tab), query, { signal });
    return {
      items: res.items.map(fromApi),
      pagination: res.pagination,
      stats: res.stats ?? [],
      filters: res.filters ?? [],
      capabilities: res.capabilities ?? {},
    };
  },
};
