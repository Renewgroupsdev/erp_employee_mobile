export type ProductStatus = 'active' | 'inactive';

/** One product as the list shows it (money already calculated by the server) */
export interface Product {
  id: string;
  code: string;
  name: string;
  imageUrl: string;
  hsn: string;
  vendor: string;
  vendorId: string;
  type: string;
  purchasePrice: number;
  marginPct: number;
  sellingPrice: number;
  gstRate: number;
  gstAmount: number;
  totalAmount: number;
  status: ProductStatus;
  /** Row actions the server allows for this role */
  canEdit: boolean;
  canDelete: boolean;
}

/** Add / Edit form: numbers are kept as text while typing */
export interface ProductForm {
  name: string;
  hsn: string;
  vendorId: string;
  typeId: string;
  description: string;
  purchasePrice: string;
  margin: string;
  discount: string;
  gstRate: string;
  status: ProductStatus;
  /** Local file picked on the phone (uploaded after save) */
  imageUri: string;
  /** Saved image on the server */
  imageUrl: string;
}

export interface Lookup {
  value: string;
  label: string;
}

/** Dropdown data served by GET inventory/products/form */
export interface ProductLookups {
  vendors: Lookup[];
  types: Lookup[];
  statuses: Lookup[];
  defaultGstRate: number;
}

export const EMPTY_PRODUCT_FORM = (gst = 18): ProductForm => ({
  name: '', hsn: '', vendorId: '', typeId: '', description: '', purchasePrice: '', margin: '0', discount: '0', gstRate: String(gst),
  status: 'active', imageUri: '', imageUrl: '',
});

const num = (s: string) => {
  const n = parseFloat(s);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Live preview: selling = purchase + margin, then discount, then GST on the discounted price */
export const calcProductPrice = (f: Pick<ProductForm, 'purchasePrice' | 'margin' | 'discount' | 'gstRate'>) => {
  const selling = num(f.purchasePrice) * (1 + num(f.margin) / 100);
  const discountAmount = (selling * Math.min(num(f.discount), 100)) / 100;
  const after = selling - discountAmount;
  const gstAmount = (after * num(f.gstRate)) / 100;
  return { selling: r2(selling), discountAmount: r2(discountAmount), gstAmount: r2(gstAmount), total: r2(after + gstAmount) };
};

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
