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

/** Shared store so the dashboard badge, notifications and Approvals screen stay in sync */
let approvals: ApprovalRequest[] = [];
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

export const getApprovals = () => approvals;
