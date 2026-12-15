import { Api, apiDelete, apiGet, apiList, apiPost, apiPut, camelizeKeys, Capabilities, ENDPOINTS, FilterDef, ListQuery, Pagination, rolePath, StatItem } from '../../../core/api';
import { EMPTY_PRODUCT_FORM, Product, ProductForm, ProductLookups, ProductStatus } from '../model/products.types';
import { MockBody, mockForm, mockList, mockRemove, mockSave } from './productsMock';

/**
 * PRODUCTS DATA LAYER.
 * USE_MOCK = true  -> sample records from productsMock.ts (same response shape as the real API).
 * USE_MOCK = false -> the real API (inventory/products ...). Nothing else in the app changes.
 */
export const USE_MOCK = true;

interface ApiProduct {
  id: string | number;
  code?: string | null;
  name?: string | null;
  imageUrl?: string | null;
  hsn?: string | null;
  vendor?: string | null;
  vendorId?: string | number | null;
  type?: string | null;
  purchasePrice?: number | null;
  marginPct?: number | null;
  sellingPrice?: number | null;
  gstRate?: number | null;
  gstAmount?: number | null;
  totalAmount?: number | null;
  status?: ProductStatus | null;
  actions?: string[] | null;
}

const fromApi = (a: ApiProduct): Product => ({
  id: String(a.id),
  code: a.code ?? '',
  name: a.name ?? '',
  imageUrl: a.imageUrl ?? '',
  hsn: a.hsn ?? '',
  vendor: a.vendor ?? '',
  vendorId: a.vendorId != null ? String(a.vendorId) : '',
  type: a.type ?? '',
  purchasePrice: a.purchasePrice ?? 0,
  marginPct: a.marginPct ?? 0,
  sellingPrice: a.sellingPrice ?? 0,
  gstRate: a.gstRate ?? 0,
  gstAmount: a.gstAmount ?? 0,
  totalAmount: a.totalAmount ?? 0,
  status: a.status ?? 'active',
  canEdit: a.actions ? a.actions.includes('edit') : true,
  canDelete: a.actions ? a.actions.includes('delete') : true,
});

interface ApiValues {
  name?: string; hsn?: string | null; vendorId?: string | number; typeId?: string | number; description?: string | null;
  purchasePrice?: number; margin?: number; discount?: number; gstRate?: number; status?: ProductStatus; imageUrl?: string | null;
}

const toForm = (v: ApiValues): ProductForm => ({
  name: v.name ?? '',
  hsn: v.hsn ?? '',
  vendorId: v.vendorId != null ? String(v.vendorId) : '',
  typeId: v.typeId != null ? String(v.typeId) : '',
  description: v.description ?? '',
  purchasePrice: v.purchasePrice ? String(v.purchasePrice) : '',
  margin: String(v.margin ?? 0),
  discount: String(v.discount ?? 0),
  gstRate: String(v.gstRate ?? 18),
  status: v.status ?? 'active',
  imageUri: '',
  imageUrl: v.imageUrl ?? '',
});

/** Body for POST / PUT (the api helpers turn the keys into snake_case) */
const toApi = (f: ProductForm): MockBody => ({
  name: f.name.trim(),
  hsn: f.hsn.trim() || null,
  vendorId: f.vendorId,
  typeId: f.typeId,
  description: f.description.trim() || null,
  purchasePrice: parseFloat(f.purchasePrice) || 0,
  margin: parseFloat(f.margin) || 0,
  discount: parseFloat(f.discount) || 0,
  gstRate: parseFloat(f.gstRate) || 0,
  status: f.status,
});

export interface ProductsQuery {
  page?: number;
  perPage?: number;
  search?: string;
  /** Any filter the server sent in `filters` (vendor, status ...): key -> chosen value */
  filters?: Record<string, string>;
}

export interface ProductsPage {
  items: Product[];
  pagination: Pagination;
  stats: StatItem[];
  filters: FilterDef[];
  capabilities: Capabilities;
}

export interface ProductFormData {
  lookups: ProductLookups;
  values: ProductForm | null;
}

interface ApiLookups {
  vendors?: { value: string | number; label: string }[];
  types?: { value: string | number; label: string }[];
  statuses?: { value: string; label: string }[];
  defaultGstRate?: number | null;
}

const lk = (l?: { value: string | number; label: string }[]) => (l ?? []).map(x => ({ value: String(x.value), label: x.label }));

export const ProductsService = {
  async list(q: ProductsQuery = {}, signal?: AbortSignal): Promise<ProductsPage> {
    const query: ListQuery = { page: q.page ?? 1, perPage: q.perPage ?? 20, search: q.search || undefined };
    Object.entries(q.filters ?? {}).forEach(([k, v]) => {
      if (v) {
        query[k] = v;
      }
    });
    const res = USE_MOCK
      ? await mockList({ ...query, vendor: q.filters?.vendor, status: q.filters?.status })
      : await apiList<ApiProduct>(ENDPOINTS.PRODUCTS, query, { signal });
    return {
      items: (res.items as ApiProduct[]).map(fromApi),
      pagination: res.pagination,
      stats: res.stats ?? [],
      filters: res.filters ?? [],
      capabilities: res.capabilities ?? {},
    };
  },

  /** GET inventory/products/form?id= : dropdown data, and the saved values when `id` is given */
  async form(id?: string, signal?: AbortSignal): Promise<ProductFormData> {
    const res = USE_MOCK
      ? await mockForm(id)
      : await apiGet<{ lookups?: ApiLookups; values?: ApiValues | null }>(ENDPOINTS.PRODUCT_FORM, { params: id ? { id } : undefined, signal });
    const l = (res.lookups ?? {}) as ApiLookups;
    return {
      lookups: {
        vendors: lk(l.vendors),
        types: lk(l.types),
        statuses: l.statuses?.length ? l.statuses : [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }],
        defaultGstRate: l.defaultGstRate ?? 18,
      },
      values: res.values ? toForm(res.values as ApiValues) : null,
    };
  },

  /** POST (new) or PUT (edit), then uploads the picked image */
  async save(id: string | undefined, form: ProductForm): Promise<Product> {
    const body = toApi(form);
    if (USE_MOCK) {
      return fromApi(await mockSave(id, body, form.imageUri || form.imageUrl));
    }
    const saved = fromApi(id ? await apiPut<ApiProduct>(ENDPOINTS.product(id), body) : await apiPost<ApiProduct>(ENDPOINTS.PRODUCTS, body));
    if (form.imageUri) {
      const data = new FormData();
      data.append('file', { uri: form.imageUri, name: `product-${saved.id}.jpg`, type: 'image/jpeg' } as unknown as Blob);
      const up = await Api.upload<{ data: Record<string, unknown> }>(rolePath(ENDPOINTS.productImage(saved.id)), data);
      saved.imageUrl = String(camelizeKeys<Record<string, unknown>>(up.data).imageUrl ?? saved.imageUrl);
    }
    return saved;
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCK) {
      await mockRemove(id);
      return;
    }
    await apiDelete(ENDPOINTS.product(id));
  },
};

export { EMPTY_PRODUCT_FORM };
