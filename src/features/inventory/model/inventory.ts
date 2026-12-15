import { Tint } from '../../../shared/ui/tint';

/** Inventory sub menu: Product / Vendor / Purchase Management. The menu response decides which tabs show. */
export type InventoryKind = 'products' | 'vendors' | 'purchases';

export interface InventoryTab {
  key: string;
  label: string;
  icon: string;
  kind: InventoryKind;
  /** API path: the menu item's `endpoint`, else the default of its kind */
  endpoint: string;
}

export const DEFAULT_ENDPOINT: Record<InventoryKind, string> = {
  products: 'inventory/products',
  vendors: 'inventory/vendors',
  purchases: 'inventory/purchases',
};

export const KIND_TEXT: Record<InventoryKind, { search: string; empty: string; icon: string }> = {
  products: { search: 'Search product by name or SKU', empty: 'No products found.', icon: 'box' },
  vendors: { search: 'Search vendor by name or phone', empty: 'No vendors found.', icon: 'users' },
  purchases: { search: 'Search purchase by number or vendor', empty: 'No purchases found.', icon: 'receipt' },
};

const norm = (s?: string | null) => (s ?? '').toLowerCase().replace(/[^a-z]/g, '');

/** Menu item (key / endpoint / label) -> which sample screen it is */
export const kindOf = (...texts: (string | null | undefined)[]): InventoryKind | undefined => {
  const n = texts.map(norm).join(' ');
  if (n.includes('product')) {
    return 'products';
  }
  if (n.includes('vendor') || n.includes('supplier')) {
    return 'vendors';
  }
  return n.includes('purchase') ? 'purchases' : undefined;
};

export interface InventoryRow {
  id: string;
  title: string;
  subtitle: string;
  facts: { label: string; value: string }[];
  badge?: { label: string; tint: Tint };
}

type Raw = Record<string, unknown>;
const s = (v: unknown) => (v == null ? '' : String(v));
const rupees = (v: unknown) => (v == null || v === '' || Number.isNaN(Number(v)) ? '-' : '₹' + Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 }));
const first = (...v: unknown[]) => v.map(s).find(Boolean) ?? '';

const badgeOf = (status: unknown): InventoryRow['badge'] => {
  const label = s(status);
  if (!label) {
    return undefined;
  }
  const n = label.toLowerCase();
  const tint: Tint = /active|paid|received|complete|approved|in.?stock/.test(n)
    ? 'green'
    : /pending|draft|partial|low/.test(n)
      ? 'orange'
      : /inactive|cancel|reject|out/.test(n)
        ? 'pink'
        : 'blue';
  return { label: label.charAt(0).toUpperCase() + label.slice(1), tint };
};

/** One API record (already camelCased) -> what the card shows. Every field is optional. */
export const toRow = (kind: InventoryKind, r: Raw): InventoryRow => {
  const id = s(r.id);
  switch (kind) {
    case 'products':
      return {
        id,
        title: first(r.name, r.title) || 'Product',
        subtitle: [r.sku, r.category].map(s).filter(Boolean).join(' · '),
        facts: [
          { label: 'Stock', value: r.stock == null ? '-' : `${s(r.stock)} ${s(r.unit)}`.trim() },
          { label: 'Price', value: rupees(r.price) },
          { label: 'Vendor', value: first(r.vendor, r.vendorName) || '-' },
        ],
        badge: badgeOf(r.status),
      };
    case 'vendors':
      return {
        id,
        title: first(r.name, r.companyName) || 'Vendor',
        subtitle: first(r.contactPerson, r.email),
        facts: [
          { label: 'Phone', value: first(r.phone, r.mobile) || '-' },
          { label: 'City', value: s(r.city) || '-' },
          { label: 'Outstanding', value: rupees(r.outstanding) },
        ],
        badge: badgeOf(r.status),
      };
    default:
      return {
        id,
        title: first(r.number, r.poNumber, r.code) || `Purchase ${id}`,
        subtitle: first(r.vendor, r.vendorName),
        facts: [
          { label: 'Date', value: s(r.date) || '-' },
          { label: 'Items', value: s(r.itemsCount ?? r.items) || '-' },
          { label: 'Amount', value: rupees(r.amount ?? r.total) },
        ],
        badge: badgeOf(r.status),
      };
  }
};
