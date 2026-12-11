export type TreatmentStatus = 'active' | 'inactive';
export type DiscountType = 'percentage' | 'flat';

/** One consumable used in a single sitting */
export interface TreatmentMaterial {
  productId: string;
  productName: string;
  unit: string;
  qty: number;
}

/** One treatment as the list shows it */
export interface Treatment {
  id: string;
  name: string;
  description: string;
  category: string;
  categoryId: string;
  maxSittings: number;
  status: TreatmentStatus;
  /** Final price per treatment, GST included */
  totalPrice: number;
  basePrice: number;
  materialsCount: number;
  /** Row actions the server allows for this role */
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

/** What the Create / Edit form holds (numbers kept as text while typing) */
export interface TreatmentForm {
  name: string;
  categoryId: string;
  maxSittings: string;
  status: TreatmentStatus;
  description: string;
  basePrice: string;
  discountType: DiscountType;
  discount: string;
  gstRate: string;
  materials: { productId: string; qty: string }[];
}

export interface Lookup {
  value: string;
  label: string;
}

export interface ProductLookup extends Lookup {
  unit: string;
}

/** Dropdown data served by GET treatments/form */
export interface TreatmentLookups {
  categories: Lookup[];
  discountTypes: Lookup[];
  products: ProductLookup[];
  defaultGstRate: number;
}

export const EMPTY_FORM = (gst = 18): TreatmentForm => ({
  name: '',
  categoryId: '',
  maxSittings: '1',
  status: 'active',
  description: '',
  basePrice: '',
  discountType: 'percentage',
  discount: '',
  gstRate: String(gst),
  materials: [],
});

export interface TreatmentFilters {
  query: string;
  /** '' = all */
  category: string;
  status: TreatmentStatus | '';
}

export const EMPTY_FILTERS: TreatmentFilters = { query: '', category: '', status: '' };

export interface PriceBreakdown {
  afterDiscount: number;
  gstAmount: number;
  total: number;
}

const num = (s: string) => {
  const n = parseFloat(s);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** Same formula as the server: discount first, then GST on the discounted price */
export const calcPrice = (f: Pick<TreatmentForm, 'basePrice' | 'discountType' | 'discount' | 'gstRate'>): PriceBreakdown => {
  const base = num(f.basePrice);
  const d = num(f.discount);
  const off = f.discountType === 'percentage' ? (base * Math.min(d, 100)) / 100 : Math.min(d, base);
  const afterDiscount = Math.max(0, base - off);
  const gstAmount = (afterDiscount * num(f.gstRate)) / 100;
  const round = (n: number) => Math.round(n * 100) / 100;
  return { afterDiscount: round(afterDiscount), gstAmount: round(gstAmount), total: round(afterDiscount + gstAmount) };
};

export const rupees = (n: number) =>
  `₹${n.toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
