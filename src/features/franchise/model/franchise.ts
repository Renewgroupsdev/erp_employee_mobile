/** Franchise Management: types and formatters (data comes from the API) */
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

export const formatRupees = (n: number) =>
  '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
