import { apiGet, apiList, ENDPOINTS, ListQuery, mockPage, Page } from '../../../core/api';
import { CALL_SUMMARY, CallRecord, SAMPLE_CALLS } from '../model/calls';

/**
 * CALL CENTER DATA LAYER (roles: admin all, manager own branch, telecaller own calls).
 * Contract: docs/API_COMPLETE_GUIDE.md -> "Call Center".
 * true  = sample data in model/calls.ts, false = real API
 */
const USE_MOCK = true;

export type CallSummary = typeof CALL_SUMMARY;

export const CallCenterService = {
  async list(query?: ListQuery, signal?: AbortSignal): Promise<Page<CallRecord>> {
    if (USE_MOCK) {
      const status = query?.status;
      const direction = query?.direction;
      const rows = SAMPLE_CALLS.filter(c => (!status || c.status === status) && (!direction || c.direction === direction));
      return mockPage(rows, query, c => `${c.customer} ${c.phone} ${c.telecaller} ${c.id}`);
    }
    return apiList<CallRecord>(ENDPOINTS.CALLS, query, { signal });
  },

  async summary(query?: ListQuery, signal?: AbortSignal): Promise<CallSummary> {
    if (USE_MOCK) {
      return CALL_SUMMARY;
    }
    return apiGet<CallSummary>(ENDPOINTS.CALLS_SUMMARY, { signal, params: query });
  },

  /** Short-lived URL of the recording (expires_in seconds) */
  async recordingUrl(id: string, signal?: AbortSignal): Promise<{ url: string; expiresIn: number }> {
    if (USE_MOCK) {
      return { url: '', expiresIn: 0 };
    }
    return apiGet<{ url: string; expiresIn: number }>(ENDPOINTS.callRecording(id), { signal });
  },
};
