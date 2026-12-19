export interface Option {
  value: string;
  label: string;
}

export interface RequestProduct extends Option {
  /** Product code / barcode printed on the label; a scan is matched against it */
  code: string;
  hsn: string;
  unitPrice: number;
  gstRate: number;
  vendor: string;
}

/** Dropdown data served by GET inventory/purchase/requests/form */
export interface RequestLookups {
  branches: Option[];
  priorities: Option[];
  products: RequestProduct[];
}

export interface RequestLine {
  productId: string;
  qty: number;
}

/** What the form holds (the date is typed as DD-MM-YYYY) */
export interface RequestForm {
  branchId: string;
  poDate: string;
  priority: string;
  notes: string;
  items: RequestLine[];
}

export const EMPTY_REQUEST_LOOKUPS: RequestLookups = { branches: [], priorities: [], products: [] };
export const EMPTY_REQUEST_FORM: RequestForm = { branchId: '', poDate: '', priority: '', notes: '', items: [{ productId: '', qty: 1 }] };

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Line amounts and totals shown under the products (the server recalculates on save) */
export const calcRequest = (items: RequestLine[], products: RequestProduct[]) => {
  const lines = items.map(i => {
    const p = products.find(x => x.value === i.productId);
    const amount = p ? p.unitPrice * i.qty : 0;
    return { product: p, amount: r2(amount), gst: r2(p ? (amount * p.gstRate) / 100 : 0) };
  });
  const subTotal = r2(lines.reduce((s, l) => s + l.amount, 0));
  const gst = r2(lines.reduce((s, l) => s + l.gst, 0));
  return { lines, subTotal, gst, total: r2(subTotal + gst) };
};

export const rs = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
