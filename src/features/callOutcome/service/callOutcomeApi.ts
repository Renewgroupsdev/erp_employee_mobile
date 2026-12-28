import { Api, apiGet, apiPost, ENDPOINTS, rolePath } from '../../../core/api';
import type { RecordingFile } from '../../../core/security/specs/NativeCallRecordings';
import { CallAnswer, CallOutcomeOption } from '../model/callOutcome.types';
import type { RecordingJob } from '../model/recording.utils';

const UPLOAD_TIMEOUT = 120000;

/** CALL OUTCOME API (contract: docs/CALL_OUTCOME_API.md) */
export const CallOutcomeApi = {
  async options(signal?: AbortSignal): Promise<CallOutcomeOption[]> {
    const data = await apiGet<{ items?: CallOutcomeOption[] }>(ENDPOINTS.CALL_OUTCOMES, { signal });
    return (data?.items ?? []).filter(o => o.key && o.label);
  },

  async save(answer: CallAnswer): Promise<void> {
    await apiPost(ENDPOINTS.CALL_OUTCOMES, answer);
  },

  async uploadRecording(job: RecordingJob, file: RecordingFile): Promise<void> {
    const form = new FormData();
    form.append('client_id', job.clientId);
    form.append('recording_id', `${job.clientId}-${file.id}`);
    form.append('phone', job.phone);
    form.append('started_at', new Date(file.addedAt - file.durationMs).toISOString());
    form.append('duration_seconds', String(Math.round(file.durationMs / 1000)));
    form.append('file', { uri: file.uri, name: file.name, type: file.mimeType });
    await Api.upload(rolePath(ENDPOINTS.CALL_RECORDINGS), form, undefined, { timeout: UPLOAD_TIMEOUT });
  },
};
