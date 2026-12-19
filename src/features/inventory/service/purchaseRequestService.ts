import { apiGet, apiPost, ENDPOINTS } from '../../../core/api';
import { dmyToIso, isoToDmy } from '../../hr/model/employeeForm';
import { EMPTY_REQUEST_FORM, Option, RequestForm, RequestLookups, RequestProduct } from '../model/purchaseRequest.types';

/** NEW PURCHASE REQUEST data layer: the real API (docs/INVENTORY_API.md, section 5). */
interface ApiLookups {
  branches?: Option[];
  priorities?: Option[];
  products?: { value: string | number; label: string; code?: string | null; hsn?: string | null; unitPrice?: number; gstRate?: number; vendor?: string | null }[];
}

interface ApiValues {
  branchId?: string | number | null;
  poDate?: string | null;
  priority?: string | null;
  notes?: string | null;
  items?: { productId: string | number; qty: number }[];
}

const opts = (l?: Option[]): Option[] => (l ?? []).map(o => ({ value: String(o.value), label: o.label }));

export const PurchaseRequestService = {
  /** GET inventory/purchase/requests/form : branches, priorities, products (with price and GST) and the starting values */
  async form(signal?: AbortSignal): Promise<{ lookups: RequestLookups; values: RequestForm }> {
    const res = await apiGet<{ lookups?: ApiLookups; values?: ApiValues }>(ENDPOINTS.PURCHASE_REQUEST_FORM, { signal });
    const l = (res.lookups ?? {}) as ApiLookups;
    const v = (res.values ?? {}) as ApiValues;
    const products: RequestProduct[] = (l.products ?? []).map(p => ({
      value: String(p.value),
      label: p.label,
      code: p.code ?? '',
      hsn: p.hsn ?? '',
      unitPrice: p.unitPrice ?? 0,
      gstRate: p.gstRate ?? 0,
      vendor: p.vendor ?? '',
    }));
    return {
      lookups: { branches: opts(l.branches), priorities: opts(l.priorities), products },
      values: {
        branchId: v.branchId != null ? String(v.branchId) : '',
        poDate: isoToDmy(v.poDate),
        priority: v.priority ?? '',
        notes: v.notes ?? '',
        items: v.items?.length ? v.items.map(i => ({ productId: String(i.productId), qty: i.qty })) : EMPTY_REQUEST_FORM.items,
      },
    };
  },

  /** POST inventory/purchase/requests */
  async send(f: RequestForm): Promise<void> {
    const body = {
      branchId: f.branchId,
      poDate: dmyToIso(f.poDate),
      priority: f.priority,
      notes: f.notes.trim() || null,
      items: f.items.filter(i => i.productId).map(i => ({ productId: i.productId, qty: i.qty })),
    };
    await apiPost(ENDPOINTS.purchase('requests'), body);
  },
};
