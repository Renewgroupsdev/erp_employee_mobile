import { apiList, apiPost, ENDPOINTS, ListQuery, mockPage, Page } from '../../../core/api';
import { ApprovalRequest, ApprovalType, decideApproval, getApprovals } from '../model/approvalsStore';

/**
 * APPROVALS DATA LAYER (roles: admin + manager = leave / bill / product, hr = leave only).
 * Contract: docs/API_COMPLETE_GUIDE.md -> "Approvals".
 * true  = the in-memory approvals store (decisions still update the dashboard badge)
 * false = real API; the store is updated after the server accepts the decision
 */
const USE_MOCK = true;

export const ApprovalsService = {
  async list(query?: ListQuery & { type?: ApprovalType }, signal?: AbortSignal): Promise<Page<ApprovalRequest>> {
    if (USE_MOCK) {
      const rows = getApprovals().filter(a => (!query?.type || a.type === query.type) && (!query?.status || a.status === query.status));
      return mockPage(rows, query, a => `${a.title} ${a.subtitle} ${a.requestedBy}`);
    }
    return apiList<ApprovalRequest>(ENDPOINTS.APPROVALS, query, { signal });
  },

  async approve(id: string, remarks?: string): Promise<void> {
    if (!USE_MOCK) {
      await apiPost(ENDPOINTS.approvalApprove(id), { remarks });
    }
    decideApproval(id, 'approved');
  },

  /** The server needs a reason (422 without remarks) */
  async reject(id: string, remarks: string): Promise<void> {
    if (!USE_MOCK) {
      await apiPost(ENDPOINTS.approvalReject(id), { remarks });
    }
    decideApproval(id, 'rejected');
  },
};
