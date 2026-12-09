import { apiList, apiPost, ENDPOINTS, ListQuery, Page } from '../../../core/api';
import { ApprovalRequest, ApprovalType, getApprovals, setApprovals } from '../model/approvalsStore';

/** APPROVALS DATA LAYER (admin + manager = leave / bill / product, hr = leave only). Always the real API. */
const mark = (id: string, status: 'approved' | 'rejected') =>
  setApprovals(getApprovals().map(a => (a.id === id ? { ...a, status } : a)));

export const ApprovalsService = {
  list(query?: ListQuery & { type?: ApprovalType }, signal?: AbortSignal): Promise<Page<ApprovalRequest>> {
    return apiList<ApprovalRequest>(ENDPOINTS.APPROVALS, query, { signal });
  },

  async approve(id: string, remarks?: string): Promise<void> {
    await apiPost(ENDPOINTS.approvalApprove(id), { remarks });
    mark(id, 'approved');
  },

  /** The server needs a reason (422 without remarks) */
  async reject(id: string, remarks: string): Promise<void> {
    await apiPost(ENDPOINTS.approvalReject(id), { remarks });
    mark(id, 'rejected');
  },
};
