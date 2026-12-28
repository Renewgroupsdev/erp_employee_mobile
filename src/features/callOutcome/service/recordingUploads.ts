import { toApiError } from '../../../core/api';
import type { CallAnswer, CallDraft } from '../model/callOutcome.types';
import { RecordingJob, toUpload } from '../model/recording.utils';
import { CallOutcomeApi } from './callOutcomeApi';
import { callUser, CallStorage } from './callStorage';
import { RecordingAccess } from './recordingAccess';

/** So long the app looks for a recording that was not there yet when the answer was given */
const SEARCH_MS = 24 * 3600000;
/** The server refused this file itself: sending it again does not help */
const REFUSED = [400, 413, 415, 422];

let running = false;

/** CALL RECORDINGS: uploaded after the answer, in the background. A failed upload never blocks the user. */
export const RecordingUploads = {
  /** Called with every answer. Never throws: the answer is more important than the recording. */
  async add(user: string, a: CallAnswer, draft: CallDraft): Promise<void> {
    if (RecordingAccess.supported) {
      const { clientId, phone, calledAt, answeredAt } = a;
      await CallStorage.saveJob(user, { clientId, phone, calledAt, answeredAt, picked: draft.picked ?? [], removed: draft.removed ?? [], sent: [] }).catch(() => undefined);
    }
  },

  /** Uploads what is there. What fails stays for the next time. Never throws. */
  async run(): Promise<void> {
    if (running) {
      return;
    }
    running = true;
    try {
      const user = callUser();
      const unsent = new Set((await CallStorage.readUnsent(user)).map(a => a.clientId));
      for (const job of await CallStorage.readJobs(user)) {
        // The server must know the call before its recording
        if (!unsent.has(job.clientId) && !(await uploadJob(user, job))) {
          return;
        }
      }
    } catch {
      // Next time
    } finally {
      running = false;
    }
  },
};

/** False = stop for now (no connection, server problem, logged out) */
const uploadJob = async (user: string, job: RecordingJob): Promise<boolean> => {
  const files = await RecordingAccess.list(Date.parse(job.calledAt) - 2000);
  const over = Date.now() - Date.parse(job.answeredAt) > SEARCH_MS;
  let current = job;
  for (const file of toUpload(job, files ?? [])) {
    if (user !== callUser()) {
      return false;
    }
    try {
      await CallOutcomeApi.uploadRecording(job, file);
    } catch (e) {
      if (!REFUSED.includes(toApiError(e).status ?? 0)) {
        return false;
      }
    }
    current = { ...current, sent: [...current.sent, file.id] };
    await CallStorage.saveJob(user, current);
  }
  if (over) {
    await CallStorage.removeJob(user, job.clientId);
  }
  return true;
};
