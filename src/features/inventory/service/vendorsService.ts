import { apiDelete, apiGet, apiList, apiPost, apiPut, ENDPOINTS, ListQuery } from '../../../core/api';
import { EMPTY_VENDOR_FORM, Vendor, VendorForm, VendorLookups, VendorStatus } from '../model/vendors.types';
import { ResourceApi, ResourcePage } from '../viewmodel/useResourceList';

/** VENDORS DATA LAYER: the real API (docs/INVENTORY_API.md, section 3). */
interface ApiVendor {
  id: string | number;
  code?: string | null;
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  gst?: string | null;
  address?: string | null;
  status?: VendorStatus | null;
  actions?: string[] | null;
}

const fromApi = (a: ApiVendor): Vendor => ({
  id: String(a.id),
  code: a.code ?? '',
  name: a.name ?? '',
  phone: a.phone ?? '',
  email: a.email ?? '',
  gst: a.gst ?? '',
  address: a.address ?? '',
  status: a.status ?? 'active',
  canEdit: a.actions ? a.actions.includes('edit') : true,
  canDelete: a.actions ? a.actions.includes('delete') : true,
});

const toForm = (a: ApiVendor): VendorForm => ({
  name: a.name ?? '',
  gst: a.gst ?? '',
  phone: a.phone ?? '',
  email: a.email ?? '',
  status: a.status ?? 'active',
  address: a.address ?? '',
});

interface VendorBody {
  name: string; gst: string; phone: string; email: string; status: VendorStatus; address: string;
}

const toApi = (f: VendorForm): VendorBody => ({
  name: f.name.trim(),
  gst: f.gst.trim().toUpperCase(),
  phone: f.phone,
  email: f.email.trim(),
  status: f.status,
  address: f.address.trim(),
});

export const VendorsService: ResourceApi<Vendor> & {
  form(id?: string, signal?: AbortSignal): Promise<{ lookups: VendorLookups; values: VendorForm | null }>;
  save(id: string | undefined, form: VendorForm): Promise<Vendor>;
} = {
  async list(q, signal): Promise<ResourcePage<Vendor>> {
    const query: ListQuery = { page: q.page, perPage: q.perPage, search: q.search || undefined };
    Object.entries(q.filters).forEach(([k, v]) => {
      if (v) {
        query[k] = v;
      }
    });
    const res = await apiList<ApiVendor>(ENDPOINTS.VENDORS, query, { signal });
    return {
      items: res.items.map(fromApi),
      pagination: res.pagination,
      stats: res.stats ?? [],
      filters: res.filters ?? [],
      capabilities: res.capabilities ?? {},
    };
  },

  /** GET inventory/vendors/form?id= */
  async form(id, signal) {
    const res = await apiGet<{ lookups?: { statuses?: { value: string; label: string }[] }; values?: ApiVendor | null }>(ENDPOINTS.VENDOR_FORM, { params: id ? { id } : undefined, signal });
    return {
      lookups: { statuses: res.lookups?.statuses?.length ? res.lookups.statuses : [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }] },
      values: res.values ? toForm(res.values as ApiVendor) : null,
    };
  },

  async save(id, form) {
    const body = toApi(form);
    return fromApi(id ? await apiPut<ApiVendor>(ENDPOINTS.vendor(id), body) : await apiPost<ApiVendor>(ENDPOINTS.VENDORS, body));
  },

  async remove(id) {
    await apiDelete(ENDPOINTS.vendor(id));
  },
};

export { EMPTY_VENDOR_FORM };
