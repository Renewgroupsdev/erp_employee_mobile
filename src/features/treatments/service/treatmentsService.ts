import {
  apiDelete,
  apiGet,
  apiList,
  apiPost,
  apiPut,
  Capabilities,
  ENDPOINTS,
  FilterOption,
  ListQuery,
  Pagination,
  StatItem,
} from '../../../core/api';
import {
  DiscountType,
  Lookup,
  ProductLookup,
  Treatment,
  TreatmentFilters,
  TreatmentForm,
  TreatmentLookups,
  TreatmentStatus,
} from '../model/treatments.types';

/**
 * TREATMENTS DATA LAYER: always the real API (docs/TREATMENTS_API.md).
 * apiList / apiGet / apiPost / apiPut already convert snake_case <-> camelCase.
 */

/** One treatment as it comes back after camelizeKeys */
interface ApiTreatment {
  id: string | number;
  name?: string | null;
  description?: string | null;
  category?: string | null;
  categoryId?: string | number | null;
  maxSittings?: number | null;
  status?: TreatmentStatus | null;
  basePrice?: number | null;
  totalPrice?: number | null;
  materialsCount?: number | null;
  discountType?: DiscountType | null;
  discount?: number | null;
  gstRate?: number | null;
  materials?: {
    productId: string | number;
    productName?: string | null;
    unit?: string | null;
    qty?: number | null;
  }[] | null;
  actions?: string[] | null;
}

const fromApi = (a: ApiTreatment): Treatment => ({
  id: String(a.id),
  name: a.name ?? '',
  description: a.description ?? '',
  category: a.category ?? '',
  categoryId: a.categoryId != null ? String(a.categoryId) : '',
  maxSittings: a.maxSittings ?? 1,
  status: a.status ?? 'active',
  totalPrice: a.totalPrice ?? 0,
  basePrice: a.basePrice ?? 0,
  materialsCount: a.materialsCount ?? a.materials?.length ?? 0,
  // No actions list (e.g. create / update answers) = allowed
  canView: a.actions ? a.actions.includes('view') : true,
  canEdit: a.actions ? a.actions.includes('edit') : true,
  canDelete: a.actions ? a.actions.includes('delete') : true,
});

/** Saved values of one treatment turned into the form's text fields */
const toForm = (a: ApiTreatment): TreatmentForm => ({
  name: a.name ?? '',
  categoryId: a.categoryId != null ? String(a.categoryId) : '',
  maxSittings: String(a.maxSittings ?? 1),
  status: a.status ?? 'active',
  description: a.description ?? '',
  basePrice: a.basePrice ? String(a.basePrice) : '',
  discountType: a.discountType ?? 'percentage',
  discount: a.discount ? String(a.discount) : '',
  gstRate: String(a.gstRate ?? 18),
  materials: (a.materials ?? []).map(m => ({ productId: String(m.productId), qty: String(m.qty ?? 1) })),
});

/** Body for POST / PUT (the api helpers turn the keys into snake_case) */
const toApi = (f: TreatmentForm) => ({
  name: f.name.trim(),
  categoryId: f.categoryId,
  maxSittings: parseInt(f.maxSittings, 10) || 1,
  status: f.status,
  description: f.description.trim() || null,
  basePrice: parseFloat(f.basePrice) || 0,
  discountType: f.discountType,
  discount: parseFloat(f.discount) || 0,
  gstRate: parseFloat(f.gstRate) || 0,
  materials: f.materials
    .filter(m => m.productId)
    .map(m => ({ productId: m.productId, qty: parseFloat(m.qty) || 1 })),
});

const options = (opts?: FilterOption[]): Lookup[] =>
  (opts ?? []).filter(o => o.value && o.value !== 'all').map(o => ({ value: String(o.value), label: o.label || o.value }));

export interface TreatmentsPage {
  items: Treatment[];
  pagination: Pagination;
  stats: StatItem[];
  categories: Lookup[];
  statuses: FilterOption[];
  capabilities: Capabilities;
}

export interface TreatmentsQuery {
  page?: number;
  perPage?: number;
  filters?: TreatmentFilters;
}

interface ApiFormLookups {
  categories?: { value: string | number; label: string }[];
  discountTypes?: { value: string; label: string }[];
  products?: { value: string | number; label: string; unit?: string | null }[];
  defaultGstRate?: number | null;
}

export interface TreatmentFormData {
  lookups: TreatmentLookups;
  /** Saved values when editing / viewing, otherwise null */
  values: TreatmentForm | null;
}

export const TreatmentsService = {
  /** One server page (search / category / status are applied by the server) */
  async listPage(q: TreatmentsQuery = {}, signal?: AbortSignal): Promise<TreatmentsPage> {
    const f = q.filters;
    const query: ListQuery = {
      page: q.page ?? 1,
      perPage: q.perPage ?? 20,
      search: f?.query.trim() || undefined,
      category: f?.category || undefined,
      status: f?.status || undefined,
    };
    const res = await apiList<ApiTreatment>(ENDPOINTS.TREATMENTS, query, { signal });
    const filter = (key: string) => res.filters?.find(x => x.key === key)?.options;
    return {
      items: res.items.map(fromApi),
      pagination: res.pagination,
      stats: res.stats ?? [],
      categories: options(filter('category')),
      statuses: filter('status') ?? [],
      capabilities: res.capabilities ?? {},
    };
  },

  /** GET treatments/form?id= : dropdown data, and the saved values when `id` is given */
  async form(id?: string, signal?: AbortSignal): Promise<TreatmentFormData> {
    const res = await apiGet<{ lookups?: ApiFormLookups; values?: ApiTreatment | null }>(ENDPOINTS.TREATMENT_FORM, {
      params: id ? { id } : undefined,
      signal,
    });
    const l = res.lookups ?? {};
    const products: ProductLookup[] = (l.products ?? []).map(p => ({
      value: String(p.value),
      label: p.label,
      unit: p.unit ?? 'piece',
    }));
    return {
      lookups: {
        categories: (l.categories ?? []).map(c => ({ value: String(c.value), label: c.label })),
        discountTypes: l.discountTypes?.length
          ? l.discountTypes.map(d => ({ value: d.value, label: d.label }))
          : [
              { value: 'percentage', label: 'Percentage (%)' },
              { value: 'flat', label: 'Flat amount (₹)' },
            ],
        products,
        defaultGstRate: l.defaultGstRate ?? 18,
      },
      values: res.values ? toForm(res.values) : null,
    };
  },

  async create(form: TreatmentForm): Promise<Treatment> {
    return fromApi(await apiPost<ApiTreatment>(ENDPOINTS.TREATMENTS, toApi(form)));
  },

  async update(id: string, form: TreatmentForm): Promise<Treatment> {
    return fromApi(await apiPut<ApiTreatment>(ENDPOINTS.treatment(id), toApi(form)));
  },

  async remove(id: string): Promise<void> {
    await apiDelete(ENDPOINTS.treatment(id));
  },
};
