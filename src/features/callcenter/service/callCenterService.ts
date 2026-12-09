import { apiGet, apiList, ENDPOINTS, ListQuery, Page } from '../../../core/api';
import { CallRecord, CallSummary } from '../model/calls';

export type { CallSummary };

/**
 * CALL CENTER DATA LAYER (roles: admin all, manager own branch, telecaller own calls).
 * Contract: docs/API_COMPLETE_GUIDE.md -> "Call Center".
 */
export const CallCenterService = {
  list(query?: ListQuery, signal?: AbortSignal): Promise<Page<CallRecord>> {
    return apiList<CallRecord>(ENDPOINTS.CALLS, query, { signal });
  },

  summary(query?: ListQuery, signal?: AbortSignal): Promise<CallSummary> {
    return apiGet<CallSummary>(ENDPOINTS.CALLS_SUMMARY, { signal, params: query });
  },

  /** Short-lived URL of the recording (expires_in seconds) */
  recordingUrl(id: string, signal?: AbortSignal): Promise<{ url: string; expiresIn: number }> {
    return apiGet<{ url: string; expiresIn: number }>(ENDPOINTS.callRecording(id), { signal });
  },
};
