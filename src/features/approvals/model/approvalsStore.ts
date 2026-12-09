import { useSyncExternalStore } from 'react';
import { apiPost, ENDPOINTS } from '../../../core/api';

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

/** Sends the decision to the server first; the store changes only after the server accepts. Never throws. */
export const decideApproval = async (id: string, status: Exclude<ApprovalStatus, 'pending'>): Promise<boolean> => {
  try {
    if (status === 'approved') {
      await apiPost(ENDPOINTS.approvalApprove(id), {});
    } else {
      await apiPost(ENDPOINTS.approvalReject(id), { remarks: 'Rejected from the mobile app' });
    }
    setApprovals(approvals.map(a => (a.id === id ? { ...a, status } : a)));
    return true;
  } catch {
    return false;
  }
};

export const useApprovalsStore = () => useSyncExternalStore(subscribe, getSnapshot);

export const usePendingApprovalCount = () =>
  useApprovalsStore().filter(a => a.status === 'pending').length;

export const getApprovals = () => approvals;
