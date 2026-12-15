import { Capabilities, FilterDef, Pagination, StatItem } from '../../../core/api';

/**
 * MOCK SERVER for Product Management. It answers in the SAME shape the real API will (already camelCased),
 * so the screens never know the difference. Turn it off with USE_MOCK in productsService.ts.
 * Nothing outside this file knows about the sample records.
 */
export interface MockProduct {
  id: string;
  code: string;
  name: string;
  imageUrl: string;
  hsn: string;
  vendorId: string;
  typeId: string;
  description: string;
  purchasePrice: number;
  margin: number;
  discount: number;
  gstRate: number;
  status: 'active' | 'inactive';
}

const VENDORS = [
  { value: '1', label: 'Madurai Traders' },
  { value: '2', label: 'Chennai Medicals' },
  { value: '3', label: 'Skin Care Supplies' },
  { value: '4', label: 'Bengaluru Surgicals' },
];
const TYPES = [
  { value: '1', label: 'Consumable' },
  { value: '2', label: 'Medicine' },
  { value: '3', label: 'Equipment' },
  { value: '4', label: 'Cosmetic' },
];

let seq = 7;
let db: MockProduct[] = [
  { id: '1', code: 'PRD-0001', name: 'Syringe', imageUrl: '', hsn: '254645', vendorId: '1', typeId: '1', description: 'Disposable 5 ml syringe', purchasePrice: 120, margin: 5, discount: 0, gstRate: 18, status: 'active' },
  { id: '2', code: 'PRD-0002', name: 'PRP Kit', imageUrl: '', hsn: '300490', vendorId: '2', typeId: '1', description: 'Platelet rich plasma kit', purchasePrice: 850, margin: 20, discount: 5, gstRate: 12, status: 'active' },
  { id: '3', code: 'PRD-0003', name: 'Minoxidil 5% Solution', imageUrl: '', hsn: '300439', vendorId: '2', typeId: '2', description: '60 ml bottle', purchasePrice: 310, margin: 25, discount: 0, gstRate: 12, status: 'active' },
  { id: '4', code: 'PRD-0004', name: 'Dermaroller 0.5 mm', imageUrl: '', hsn: '901890', vendorId: '4', typeId: '3', description: 'Micro-needling roller', purchasePrice: 450, margin: 30, discount: 10, gstRate: 18, status: 'inactive' },
  { id: '5', code: 'PRD-0005', name: 'Vitamin C Serum', imageUrl: '', hsn: '330499', vendorId: '3', typeId: '4', description: '30 ml serum', purchasePrice: 540, margin: 35, discount: 0, gstRate: 18, status: 'active' },
  { id: '6', code: 'PRD-0006', name: 'Surgical Gloves (box)', imageUrl: '', hsn: '401511', vendorId: '4', typeId: '1', description: 'Box of 100', purchasePrice: 280, margin: 15, discount: 0, gstRate: 12, status: 'active' },
];

const wait = <T,>(v: T) => new Promise<T>(res => setTimeout(() => res(v), 250));
const r2 = (n: number) => Math.round(n * 100) / 100;
const label = (list: { value: string; label: string }[], v: string) => list.find(x => x.value === v)?.label ?? '';

/** What the server returns for one product row */
const row = (p: MockProduct) => {
  const selling = p.purchasePrice * (1 + p.margin / 100);
  const after = selling - (selling * p.discount) / 100;
  const gstAmount = (after * p.gstRate) / 100;
  return {
    id: p.id, code: p.code, name: p.name, imageUrl: p.imageUrl, hsn: p.hsn,
    vendor: label(VENDORS, p.vendorId), vendorId: p.vendorId, type: label(TYPES, p.typeId),
    purchasePrice: p.purchasePrice, marginPct: p.margin, sellingPrice: r2(selling),
    gstRate: p.gstRate, gstAmount: r2(gstAmount), totalAmount: r2(after + gstAmount), status: p.status,
    actions: ['edit', 'delete'],
  };
};

export interface MockListResult {
  items: ReturnType<typeof row>[];
  pagination: Pagination;
  stats: StatItem[];
  filters: FilterDef[];
  capabilities: Capabilities;
}

export const mockList = (q: { page?: number; perPage?: number; search?: string; vendor?: string; status?: string }): Promise<MockListResult> => {
  const s = (q.search ?? '').trim().toLowerCase();
  const all = db.filter(
    p =>
      (!q.vendor || p.vendorId === q.vendor) &&
      (!q.status || p.status === q.status) &&
      (!s || [p.name, p.code, label(VENDORS, p.vendorId)].some(v => v.toLowerCase().includes(s))),
  );
  const perPage = q.perPage ?? 20;
  const page = q.page ?? 1;
  const items = all.slice((page - 1) * perPage, page * perPage).map(row);
  return wait({
    items,
    pagination: { page, perPage, total: all.length, totalPages: Math.max(1, Math.ceil(all.length / perPage)), hasMore: page * perPage < all.length },
    stats: [
      { key: 'total', label: 'Total products', value: db.length, icon: 'box', tone: 'blue' },
      { key: 'active', label: 'Active', value: db.filter(p => p.status === 'active').length, icon: 'check', tone: 'green' },
      { key: 'inactive', label: 'Inactive', value: db.filter(p => p.status === 'inactive').length, icon: 'clock', tone: 'orange' },
      { key: 'vendors', label: 'Vendors', value: new Set(db.map(p => p.vendorId)).size, icon: 'users', tone: 'purple' },
    ],
    filters: [
      { key: 'vendor', label: 'All Vendor', type: 'select', value: q.vendor ?? '', options: VENDORS.map(v => ({ ...v, count: db.filter(p => p.vendorId === v.value).length })) },
      {
        key: 'status', label: 'All Status', type: 'select', value: q.status ?? '',
        options: [
          { value: 'active', label: 'Active', count: db.filter(p => p.status === 'active').length },
          { value: 'inactive', label: 'Inactive', count: db.filter(p => p.status === 'inactive').length },
        ],
      },
    ],
    capabilities: { create: true, edit: true, delete: true },
  });
};

export const mockForm = (id?: string) => {
  const p = id ? db.find(x => x.id === id) : undefined;
  return wait({
    lookups: { vendors: VENDORS, types: TYPES, statuses: [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }], defaultGstRate: 18 },
    values: p ? { ...p } : null,
  });
};

export interface MockBody {
  name: string; hsn: string | null; vendorId: string; typeId: string; description: string | null;
  purchasePrice: number; margin: number; discount: number; gstRate: number; status: 'active' | 'inactive';
}

export const mockSave = (id: string | undefined, b: MockBody, imageUrl: string) => {
  if (id) {
    db = db.map(p => (p.id === id ? { ...p, ...b, hsn: b.hsn ?? '', description: b.description ?? '', imageUrl: imageUrl || p.imageUrl } : p));
    return wait(row(db.find(p => p.id === id) as MockProduct));
  }
  const p: MockProduct = { id: String(seq), code: `PRD-${String(seq).padStart(4, '0')}`, imageUrl, ...b, hsn: b.hsn ?? '', description: b.description ?? '' };
  seq += 1;
  db = [p, ...db];
  return wait(row(p));
};

export const mockRemove = (id: string) => {
  db = db.filter(p => p.id !== id);
  return wait(undefined);
};
