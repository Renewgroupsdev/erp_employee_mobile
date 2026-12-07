/** Branch Management: type, sample data and a tiny store (replace with API calls later) */
export type BranchStatus = 'Active' | 'Inactive';

export interface Branch {
  id: string;
  code: string;
  name: string;
  head: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  address: string;
  opened: string;
  status: BranchStatus;
  customers: number;
  employees: number;
  monthlySales: number;
}

const base = { head: 'Renew plus', state: 'Tamil Nadu', email: '-', opened: '19 Nov 2026', status: 'Active' as BranchStatus, customers: 0, monthlySales: 0 };

const SAMPLE_BRANCHES: Branch[] = [
  { ...base, id: '9', code: 'BR09', name: 'R.S puram', city: 'R.S Puram', phone: '805690111', employees: 2, address: 'D.No. 36/21A, 4th Floor, Ashirwad Complex, Diwan Bahadur Rd, R.S. Puram, Coimbatore, Tamil Nadu 641002' },
  { ...base, id: '8', code: 'BR08', name: 'Karaikal', city: 'Karaikal', phone: '760486111', employees: 1, address: 'Main Road, Karaikal, Puducherry 609602' },
  { ...base, id: '7', code: 'BR07', name: 'Tiruvallur', city: 'Tiruvallur', phone: '91915060', employees: 1, address: 'Bazaar Street, Tiruvallur, Tamil Nadu 602001' },
  { ...base, id: '6', code: 'BR06', name: 'Tirunelveli', city: 'Tirunelveli', phone: '9190800', employees: 1, address: 'Palayamkottai Road, Tirunelveli, Tamil Nadu 627002' },
  { ...base, id: '5', code: 'BR05', name: 'Salem', city: 'Salem', phone: '-', employees: 1, address: '-' },
  { ...base, id: '4', code: 'BR04', name: 'Erode', city: 'Erode', phone: '-', employees: 1, address: '-' },
  { ...base, id: '3', code: 'BR03', name: 'Coimbatore', city: 'Coimbatore', phone: '-', employees: 1, address: '-' },
  { ...base, id: '2', code: 'BR02', name: 'Chennai', city: 'Chennai', phone: '-', employees: 1, address: '-' },
  { ...base, id: '1', code: 'BR01', name: 'Renew Madurai', city: 'Madurai', phone: '-', employees: 1, address: '-' },
];

let list: Branch[] = [...SAMPLE_BRANCHES];

/** Shared by the list and the detail screen so a delete sticks while the app is open */
export const BranchStore = {
  all: () => list,
  get: (id: string) => list.find(b => b.id === id),
  remove: (id: string) => {
    list = list.filter(b => b.id !== id);
  },
};

export const formatRupees = (n: number) =>
  '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
