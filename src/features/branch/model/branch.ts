/** Branch Management types (data comes from the API) */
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


export const formatRupees = (n?: number) =>
  '₹' + (n ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
