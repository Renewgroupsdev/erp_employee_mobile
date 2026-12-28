import type { RecordingFile } from '../../../core/security/specs/NativeCallRecordings';

/** Times of the phone's media list are whole seconds */
const SLACK_MS = 2000;

/** A call whose recordings are wanted. Kept on the phone until they are uploaded. */
export interface RecordingJob {
  clientId: string;
  phone: string;
  calledAt: string;
  answeredAt: string;
  /** Files the user chose / took away on the Call outcome screen (ids) */
  picked: string[];
  removed: string[];
  /** Files the server already has (ids) */
  sent: string[];
}

/** True only when the file name has the called number in it, with or without a country code */
export const hasNumber = (fileName: string, phone: string): boolean => {
  const digits = phone.replace(/\D/g, '').slice(-10);
  return digits.length >= 7 && new RegExp(`(^|\\D)\\d{0,4}[\\s-]?${digits.split('').join('[\\s-]?')}(?!\\d)`).test(fileName);
};

/** Recorded between the tap on Call and the answer. The file is added when the call ends: that may be after the answer. */
export const inWindow = (f: RecordingFile, calledAt: string, answeredAt: number): boolean =>
  f.addedAt >= Date.parse(calledAt) - SLACK_MS && f.addedAt - f.durationMs <= answeredAt + SLACK_MS;

export interface Choice {
  picked?: string[];
  removed?: string[];
}

/** Sent without asking only when the number matches. Every other file needs the choice of the user. */
export const isAttached = (f: RecordingFile, phone: string, c: Choice): boolean =>
  !!c.picked?.includes(f.id) || (hasNumber(f.name, phone) && !c.removed?.includes(f.id));

/** The files of this job the server does not have yet */
export const toUpload = (job: RecordingJob, files: RecordingFile[]): RecordingFile[] =>
  files.filter(f => !job.sent.includes(f.id) && inWindow(f, job.calledAt, Date.parse(job.answeredAt)) && isAttached(f, job.phone, job));

/** 69077 -> "1:09" */
export const durationLabel = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
