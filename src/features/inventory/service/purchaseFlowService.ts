import { Api, apiGet, apiPost, ENDPOINTS, rolePath } from '../../../core/api';
import { dmyToIso, isoToDmy } from '../../hr/model/employeeForm';
import { ApprovalData, InwardForm, InwardHeader, InwardLine, InwardLookups, num, PurchaseDetail, TransferForm, TransferLookups } from '../model/purchaseFlow.types';

/**
 * View a record, cancel a PO, receive goods (inward) and transfer stock.
 * The real API (docs/INVENTORY_API.md, sections 6 to 11).
 */
interface InwardFormResponse {
  header: InwardHeader;
  lookups?: { stores?: { value: string | number; label: string }[]; noteTypes?: { value: string; label: string }[] };
  lines?: (Omit<InwardLine, 'id'> & { id: string | number })[];
  values?: { storeId?: string | number | null; billRef?: string | null; billDate?: string | null };
}

interface TransferFormResponse {
  lookups?: {
    stores?: { value: string | number; label: string }[];
    products?: { value: string | number; label: string; code?: string | null }[];
    batches?: { productId: string | number; batchNo: string; storeId: string | number; available?: number }[];
  };
  values?: TransferForm;
}

export const PurchaseFlowService = {
  /** GET inventory/purchase/{tab}/{id} */
  detail(tab: string, id: string, signal?: AbortSignal): Promise<PurchaseDetail> {
    return apiGet<PurchaseDetail>(ENDPOINTS.purchaseDetail(tab, id), { signal });
  },

  /** POST inventory/purchase/{tab}/{id}/{key} : any button the server sent (approve, reject, cancel ...) */
  async act(tab: string, id: string, key: string, reason?: string): Promise<void> {
    await apiPost(ENDPOINTS.purchaseAction(tab, id, key), reason?.trim() ? { reason: reason.trim() } : {});
  },

  /** GET inventory/purchase/requests/{id}/approval : products with stock, request price and every vendor's quote */
  async approvalForm(id: string, signal?: AbortSignal): Promise<ApprovalData> {
    const d = await apiGet<ApprovalData>(ENDPOINTS.purchaseRequestApproval(id), { signal });
    // ids may be numbers on the wire: the screen keys its state by string ids
    return { ...d, info: d.info ?? [], items: (d.items ?? []).map(it => ({ ...it, id: String(it.id), central: it.central ?? 0, branch: it.branch ?? 0, lastQuote: it.lastQuote ?? null, quotes: (it.quotes ?? []).map(q => ({ ...q, vendorId: String(q.vendorId) })) })) };
  },

  /** POST inventory/purchase/requests/{id}/approve : the vendor chosen for each product (one PO is raised per vendor) */
  async approve(id: string, items: { itemId: string; vendorId: string; unitPrice: number; proformaUrl: string | null }[], remarks: string): Promise<void> {
    const body = { items, remarks: remarks.trim() || null };
    await apiPost(ENDPOINTS.purchaseAction('requests', id, 'approve'), body);
  },

  /** POST inventory/purchase/requests/{id}/proforma (multipart): the vendor's proforma invoice of one product */
  async uploadProforma(id: string, itemId: string, f: { uri: string; name: string; type: string }): Promise<string> {
    const form = new FormData();
    form.append('item_id', itemId);
    form.append('file', f as unknown as Blob);
    const res = await Api.upload<{ data: { url?: string } }>(rolePath(ENDPOINTS.purchaseRequestProforma(id)), form);
    return res.data?.url ?? '';
  },

  /** GET inventory/purchase/orders/{id}/inward-form */
  async inwardForm(id: string, signal?: AbortSignal): Promise<{ header: InwardHeader; lookups: InwardLookups; lines: InwardLine[]; values: { storeId: string; billRef: string; billDate: string } }> {
    const r = await apiGet<InwardFormResponse>(ENDPOINTS.purchaseOrderInwardForm(id), { signal });
    return {
      header: r.header ?? { poNo: id, vendor: '' },
      lookups: { stores: (r.lookups?.stores ?? []).map(o => ({ value: String(o.value), label: o.label })), noteTypes: r.lookups?.noteTypes?.length ? r.lookups.noteTypes : [{ value: 'debit', label: 'Debit Note' }, { value: 'credit', label: 'Credit Note' }] },
      lines: (r.lines ?? []).map(l => ({ ...l, id: String(l.id), unitPrice: l.unitPrice ?? 0, gstRate: l.gstRate ?? 0, inHand: l.inHand ?? 0, batchNo: l.batchNo ?? '' })),
      values: { storeId: r.values?.storeId != null ? String(r.values.storeId) : '', billRef: r.values?.billRef ?? '', billDate: isoToDmy(r.values?.billDate) },
    };
  },

  /** POST inventory/purchase/orders/{id}/inward : one request, every line with its batch */
  async saveInward(id: string, lines: InwardLine[], f: InwardForm): Promise<void> {
    const body = {
      storeId: f.storeId,
      billRef: f.billRef.trim(),
      billDate: dmyToIso(f.billDate) || null,
      lines: lines.map((l, i) => {
        const e = f.entries[i];
        return { lineId: l.id, batchNo: e.batchNo.trim(), mfg: dmyToIso(e.mfg) || null, expiry: dmyToIso(e.expiry) || null, received: e.received, damaged: e.damaged, free: e.free };
      }),
      freight: num(f.freight),
      otherCharges: num(f.other),
      cashDiscount: num(f.discount),
      roundOff: num(f.roundOff),
      remarks: f.remarks.trim() || null,
      note: f.raiseNote ? { type: f.noteType, reason: f.noteReason.trim() } : null,
    };
    await apiPost(ENDPOINTS.purchaseOrderInward(id), body);
  },

  /** GET inventory/purchase/transfers/form */
  async transferForm(signal?: AbortSignal): Promise<{ lookups: TransferLookups; values: TransferForm }> {
    const r = await apiGet<TransferFormResponse>(ENDPOINTS.STOCK_TRANSFER_FORM, { signal });
    return {
      lookups: {
        stores: (r.lookups?.stores ?? []).map(o => ({ value: String(o.value), label: o.label })),
        products: (r.lookups?.products ?? []).map(p => ({ value: String(p.value), label: p.label, code: p.code ?? '' })),
        batches: (r.lookups?.batches ?? []).map(b => ({ productId: String(b.productId), batchNo: b.batchNo, storeId: String(b.storeId), available: b.available ?? 0 })),
      },
      values: r.values?.lines?.length ? r.values : { fromId: '', toId: '', remarks: '', lines: [{ productId: '', batchNo: '', qty: 0 }] },
    };
  },

  /** POST inventory/purchase/transfers */
  async transfer(f: TransferForm): Promise<void> {
    const body = {
      fromId: f.fromId,
      toId: f.toId,
      remarks: f.remarks.trim() || null,
      items: f.lines.filter(l => l.productId).map(l => ({ productId: l.productId, batchNo: l.batchNo, qty: l.qty })),
    };
    await apiPost(ENDPOINTS.STOCK_TRANSFERS, body);
  },
};
