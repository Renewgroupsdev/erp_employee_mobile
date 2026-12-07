/** Franchise Management: type, sample data and a tiny store (replace with API calls later) */
export type FranchiseStatus = 'Active' | 'Pending' | 'Inactive';

export interface Franchise {
  id: string;
  code: string;
  name: string;
  ownerCompany: string;
  ownerName: string;
  city: string;
  state: string;
  status: FranchiseStatus;
  totalSales: number;
  renewShare: number;
  franchiseSharePct: number;
  companySharePct: number;
  effectiveFrom: string;
  agreementStart: string;
  agreementEnd: string;
  phone: string;
  email: string;
  gst: string;
  employees: number;
}

const base = { ownerCompany: 'renew plus', state: 'Tamil Nadu', status: 'Active' as FranchiseStatus, totalSales: 0, renewShare: 0, franchiseSharePct: 70, companySharePct: 30, effectiveFrom: '19 Nov 2026', agreementStart: '19 Nov 2026', agreementEnd: '18 Nov 2029', phone: '-', email: '-', gst: '-', employees: 0 };

const SAMPLE_FRANCHISES: Franchise[] = [
  { ...base, id: '4', code: 'FR04', name: 'Tiruppur', ownerName: 'pooja', city: 'Tiruppur' },
  { ...base, id: '3', code: 'FR03', name: 'Saravanapatti', ownerName: 'pooja', city: 'Saravanapatti' },
  { ...base, id: '2', code: 'FR02', name: 'Tenkasi', ownerName: 'pooja', city: 'Tenkasi' },
  { ...base, id: '1', code: 'FR01', name: 'Trichy', ownerName: 'pooja', ownerCompany: 'renew +', city: 'Trichy' },
];

let list: Franchise[] = [...SAMPLE_FRANCHISES];

/** Shared by the list and the detail screen so a delete sticks while the app is open */
export const FranchiseStore = {
  all: () => list,
  get: (id: string) => list.find(f => f.id === id),
  remove: (id: string) => {
    list = list.filter(f => f.id !== id);
  },
};

export const formatRupees = (n: number) =>
  '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
