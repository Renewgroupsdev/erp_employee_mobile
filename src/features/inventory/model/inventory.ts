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
