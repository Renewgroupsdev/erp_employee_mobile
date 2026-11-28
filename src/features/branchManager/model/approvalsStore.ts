import { useSyncExternalStore } from 'react';

export type ApprovalType = 'leave' | 'bill' | 'product';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface ApprovalEmployee {
  empId?: string;
  branch?: string;
  /** ISO date, e.g. "2023-04-10" */
  joined?: string;
}

export interface ApprovalRequest {
  id: string;
  type: ApprovalType;
  title: string;
  subtitle: string;
  requestedBy: string;
  /** The employee the request is about / from. Shown in the card's dropdown ("—" if missing). */
  employee?: ApprovalEmployee;
  time: string;
  /** Right-side highlight (amount, days, qty) */
  highlight?: string;
  details: { label: string; value: string }[];
  status: ApprovalStatus;
}

export const APPROVAL_LABELS: Record<ApprovalType, string> = {
  leave: 'Leave',
  bill: 'Bills',
  product: 'Products',
};

/** Sample data. Replace with your API: load the list and call setApprovals(...). */
const MOCK_APPROVALS: ApprovalRequest[] = [
  {
    id: 'ap1',
    type: 'leave',
    title: 'Casual leave · 2 days',
    subtitle: 'Priya Nair · Dermatologist',
    requestedBy: 'Priya Nair',
    employee: { empId: 'RNG-EMP-1004', branch: 'Renew Madurai', joined: '2023-04-10' },
    time: '2h ago',
    highlight: '2 days',
    status: 'pending',
    details: [
      { label: 'From', value: '27 Nov 2026' },
      { label: 'To', value: '28 Nov 2026' },
      { label: 'Reason', value: 'Family function' },
      { label: 'Leave balance', value: '6 days' },
    ],
  },
  {
    id: 'ap2',
    type: 'leave',
    title: 'Sick leave · 1 day',
    subtitle: 'Meena S · Therapist',
    requestedBy: 'Meena S',
    employee: { empId: 'RNG-EMP-1007', branch: 'Renew Madurai', joined: '2024-01-15' },
    time: '5h ago',
    highlight: '1 day',
    status: 'pending',
    details: [
      { label: 'Date', value: '27 Nov 2026' },
      { label: 'Reason', value: 'Fever' },
      { label: 'Leave balance', value: '4 days' },
    ],
  },
  {
    id: 'ap3',
    type: 'bill',
    title: 'Discount approval · INV-2045',
    subtitle: 'Rahul V · PRP therapy',
    requestedBy: 'Divya L (Cashier)',
    employee: { empId: 'RNG-EMP-1011', branch: 'Renew Madurai', joined: '2022-09-05' },
    time: '1h ago',
    highlight: '₹7,200',
    status: 'pending',
    details: [
      { label: 'Bill amount', value: '₹8,000' },
      { label: 'Discount asked', value: '10% (₹800)' },
      { label: 'Payable', value: '₹7,200' },
      { label: 'Reason', value: 'Package customer' },
    ],
  },
  {
    id: 'ap4',
    type: 'bill',
    title: 'Bill cancellation · INV-2044',
    subtitle: 'Mohan D · Shampoo kit',
    requestedBy: 'Divya L (Cashier)',
    employee: { empId: 'RNG-EMP-1011', branch: 'Renew Madurai', joined: '2022-09-05' },
    time: 'Yesterday',
    highlight: '₹1,450',
    status: 'pending',
    details: [
      { label: 'Bill amount', value: '₹1,450' },
      { label: 'Reason', value: 'Customer changed mind' },
    ],
  },
  {
    id: 'ap5',
    type: 'product',
    title: 'Stock request · Paracetamol 500mg',
    subtitle: 'Arun Kumar · Pharmacist',
    requestedBy: 'Arun Kumar',
    employee: { empId: 'RNG-EMP-1006', branch: 'Renew Madurai', joined: '2023-11-20' },
    time: '3h ago',
    highlight: '200 pcs',
    status: 'pending',
    details: [
      { label: 'Current stock', value: '12 pcs' },
      { label: 'Minimum level', value: '50 pcs' },
      { label: 'Quantity requested', value: '200 pcs' },
      { label: 'Estimated cost', value: '₹1,800' },
    ],
  },
  {
    id: 'ap6',
    type: 'product',
    title: 'Stock request · Vitamin C Serum',
    subtitle: 'Arun Kumar · Pharmacist',
    requestedBy: 'Arun Kumar',
    employee: { empId: 'RNG-EMP-1006', branch: 'Renew Madurai', joined: '2023-11-20' },
    time: 'Yesterday',
    highlight: '40 pcs',
    status: 'approved',
    details: [
      { label: 'Current stock', value: '0 pcs' },
      { label: 'Quantity requested', value: '40 pcs' },
      { label: 'Estimated cost', value: '₹14,000' },
    ],
  },
];

/** Shared store so the dashboard badge, notifications and Approvals screen stay in sync */
let approvals: ApprovalRequest[] = MOCK_APPROVALS;
const listeners = new Set<() => void>();

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const getSnapshot = () => approvals;

export const setApprovals = (next: ApprovalRequest[]) => {
  approvals = next;
  listeners.forEach(l => l());
};

/** TODO: call your API first, then update the list */
export const decideApproval = (id: string, status: Exclude<ApprovalStatus, 'pending'>) =>
  setApprovals(approvals.map(a => (a.id === id ? { ...a, status } : a)));

export const useApprovalsStore = () => useSyncExternalStore(subscribe, getSnapshot);

export const usePendingApprovalCount = () =>
  useApprovalsStore().filter(a => a.status === 'pending').length;
