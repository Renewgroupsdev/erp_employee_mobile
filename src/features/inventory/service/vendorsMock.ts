import { Capabilities, FilterDef, Pagination, StatItem } from '../../../core/api';

/**
 * MOCK SERVER for Vendor Management: answers in the same shape the real API will (see productsMock.ts).
 * Switch both off with USE_MOCK in productsService.ts.
 */
interface MockVendor {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string;
  gst: string;
  address: string;
  status: 'active' | 'inactive';
}

let seq = 6;
let db: MockVendor[] = [
  { id: '1', code: 'VEN-0001', name: 'Madurai Traders', phone: '4587265156', email: 'maduraitraders@gmail.com', gst: '07AAAAA0000A1Z5', address: '12, West Masi Street, Madurai', status: 'active' },
  { id: '2', code: 'VEN-0002', name: 'Chennai Medicals', phone: '9840012345', email: 'sales@chennaimedicals.in', gst: '33AABCM1234F1Z5', address: '45, Anna Salai, Chennai', status: 'active' },
  { id: '3', code: 'VEN-0003', name: 'Skin Care Supplies', phone: '9894412345', email: 'orders@skincaresupplies.in', gst: '33AAACS5678K1Z2', address: '8, Gandhipuram, Coimbatore', status: 'active' },
  { id: '4', code: 'VEN-0004', name: 'Bengaluru Surgicals', phone: '9731054321', email: 'info@blrsurgicals.com', gst: '29AAFCB9012L1Z8', address: '77, Residency Road, Bengaluru', status: 'inactive' },
  { id: '5', code: 'VEN-0005', name: 'Salem Pharma Distributors', phone: '9442267890', email: 'salempharma@gmail.com', gst: '33AAHCS3456M1Z1', address: '3, Fairlands, Salem', status: 'active' },
];

const wait = <T,>(v: T) => new Promise<T>(res => setTimeout(() => res(v), 250));

const row = (v: MockVendor) => ({ ...v, actions: ['edit', 'delete'] });

export interface MockVendorList {
  items: ReturnType<typeof row>[];
  pagination: Pagination;
  stats: StatItem[];
  filters: FilterDef[];
  capabilities: Capabilities;
}

export const mockVendorList = (q: { page?: number; perPage?: number; search?: string; status?: string }): Promise<MockVendorList> => {
  const s = (q.search ?? '').trim().toLowerCase();
  const all = db.filter(v => (!q.status || v.status === q.status) && (!s || [v.name, v.phone, v.email, v.gst, v.code].some(x => x.toLowerCase().includes(s))));
  const perPage = q.perPage ?? 20;
  const page = q.page ?? 1;
  return wait({
    items: all.slice((page - 1) * perPage, page * perPage).map(row),
    pagination: { page, perPage, total: all.length, totalPages: Math.max(1, Math.ceil(all.length / perPage)), hasMore: page * perPage < all.length },
    stats: [
      { key: 'total', label: 'Total vendors', value: db.length, icon: 'users', tone: 'blue' },
      { key: 'active', label: 'Active', value: db.filter(v => v.status === 'active').length, icon: 'check', tone: 'green' },
      { key: 'inactive', label: 'Inactive', value: db.filter(v => v.status === 'inactive').length, icon: 'clock', tone: 'orange' },
    ],
    filters: [
      {
        key: 'status', label: 'All Status', type: 'select', value: q.status ?? '',
        options: [
          { value: 'active', label: 'Active', count: db.filter(v => v.status === 'active').length },
          { value: 'inactive', label: 'Inactive', count: db.filter(v => v.status === 'inactive').length },
        ],
      },
    ],
    capabilities: { create: true, edit: true, delete: true },
  });
};

export const mockVendorForm = (id?: string) =>
  wait({
    lookups: { statuses: [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }] },
    values: id ? db.find(v => v.id === id) ?? null : null,
  });

export interface MockVendorBody {
  name: string; gst: string; phone: string; email: string; status: 'active' | 'inactive'; address: string;
}

export const mockVendorSave = (id: string | undefined, b: MockVendorBody) => {
  if (id) {
    db = db.map(v => (v.id === id ? { ...v, ...b } : v));
    return wait(row(db.find(v => v.id === id) as MockVendor));
  }
  const v: MockVendor = { id: String(seq), code: `VEN-${String(seq).padStart(4, '0')}`, ...b };
  seq += 1;
  db = [v, ...db];
  return wait(row(v));
};

export const mockVendorRemove = (id: string) => {
  db = db.filter(v => v.id !== id);
  return wait(undefined);
};
