import { PurchaseTone } from './purchase.types';

/** Everything below is what the purchase view / inward / transfer screens receive from the API. */

export interface JourneyStep {
  key: string;
  label: string;
  /** Number of the linked record, e.g. "PO-2026-0003", or "" when it does not exist yet */
  ref: string;
  state: 'done' | 'current' | 'todo';
}

export interface DetailItem {
  name: string;
  code: string;
  amount: string;
  facts: { label: string; value: string }[];
}

/** One record opened from a list (purchase request, purchase order) */
export interface PurchaseDetail {
  kind: string;
  number: string;
  subtitle: string;
  status: { label: string; tone: PurchaseTone };
  totalLabel: string;
  totalValue: string;
  journey: JourneyStep[];
  info: { label: string; value: string; tone?: PurchaseTone }[];
  itemsLabel: string;
  items: DetailItem[];
  totals: { label: string; value: string; grand?: boolean }[];
}

/* ---------------- Purchase inward (receive goods against a PO) ---------------- */
export interface Option {
  value: string;
  label: string;
}

export interface InwardLine {
  id: string;
  name: string;
  code: string;
  gstRate: number;
  unitPrice: number;
  ordered: number;
  received: number;
  pending: number;
  /** Stock of this product already in the central store */
  inHand: number;
  batchNo: string;
}

export interface InwardLookups {
  stores: Option[];
  noteTypes: Option[];
}

export interface InwardHeader {
  poNo: string;
  vendor: string;
}

/** What the user types for one line */
export interface InwardEntry {
  batchNo: string;
  mfg: string;
  expiry: string;
  received: number;
  damaged: number;
  free: number;
}

export interface InwardForm {
  storeId: string;
  billRef: string;
  billDate: string;
  freight: string;
  other: string;
  discount: string;
  roundOff: string;
  remarks: string;
  raiseNote: boolean;
  noteType: string;
  noteReason: string;
  entries: InwardEntry[];
}

export const num = (s: string) => {
  const n = parseFloat(s.replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

export const calcInward = (lines: InwardLine[], f: InwardForm) => {
  const received = f.entries.reduce((s, e) => s + e.received, 0);
  const damaged = f.entries.reduce((s, e) => s + e.damaged, 0);
  const free = f.entries.reduce((s, e) => s + e.free, 0);
  const pendingBefore = lines.reduce((s, l) => s + l.pending, 0);
  const itemsTotal = lines.reduce((s, l, i) => {
    const e = f.entries[i];
    return s + (e ? Math.max(0, e.received - e.damaged) * l.unitPrice * (1 + l.gstRate / 100) : 0);
  }, 0);
  const charges = num(f.freight) + num(f.other) - num(f.discount) + num(f.roundOff);
  return {
    received,
    damaged,
    free,
    intoStock: Math.max(0, received - damaged) + free,
    pendingAfter: Math.max(0, pendingBefore - received),
    itemsTotal,
    charges,
    net: itemsTotal + charges,
  };
};

/* ---------------- Stock transfer ---------------- */
export interface TransferBatch {
  productId: string;
  batchNo: string;
  storeId: string;
  available: number;
}

export interface TransferProduct extends Option {
  code: string;
}

export interface TransferLookups {
  stores: Option[];
  products: TransferProduct[];
  batches: TransferBatch[];
}

export interface TransferLine {
  productId: string;
  batchNo: string;
  qty: number;
}

export interface TransferForm {
  fromId: string;
  toId: string;
  remarks: string;
  lines: TransferLine[];
}

export const EMPTY_TRANSFER_LOOKUPS: TransferLookups = { stores: [], products: [], batches: [] };
export const EMPTY_TRANSFER_FORM: TransferForm = { fromId: '', toId: '', remarks: '', lines: [{ productId: '', batchNo: '', qty: 0 }] };

/* ---------------- Approve a purchase request (choose the vendor per product) ---------------- */
export interface ApprovalQuote {
  vendorId: string;
  vendor: string;
  /** Quoted unit price (excl. GST) */
  price: number;
}

export interface ApprovalItem {
  id: string;
  name: string;
  code: string;
  hsn: string;
  /** Stock in hand */
  central: number;
  branch: number;
  qty: number;
  gstRate: number;
  /** Price the branch assumed when it raised the request */
  requestPrice: number;
  lastQuote: number | null;
  quotes: ApprovalQuote[];
}

export interface ApprovalData {
  no: string;
  status: { label: string; tone: import('./purchase.types').PurchaseTone };
  subtitle: string;
  info: { label: string; value: string }[];
  items: ApprovalItem[];
}

/** What the approver picked for one product */
export interface ApprovalChoice {
  vendorId: string;
  proformaName: string;
  proformaUrl: string;
}

export const leastQuote = (it: ApprovalItem): ApprovalQuote | undefined => it.quotes.reduce<ApprovalQuote | undefined>((m, q) => (!m || q.price < m.price ? q : m), undefined);

export const calcApproval = (items: ApprovalItem[], choice: Record<string, ApprovalChoice>) => {
  let sub = 0;
  let gst = 0;
  const vendors = new Set<string>();
  const lines = items.map(it => {
    const q = it.quotes.find(x => x.vendorId === choice[it.id]?.vendorId);
    const price = q?.price ?? 0;
    const amount = price * it.qty;
    if (q) {
      vendors.add(q.vendorId);
    }
    sub += amount;
    gst += (amount * it.gstRate) / 100;
    return { quote: q, price, amount: amount * (1 + it.gstRate / 100) };
  });
  return { lines, sub, gst, total: sub + gst, orders: vendors.size };
};
