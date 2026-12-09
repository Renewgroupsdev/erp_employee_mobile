/** Call Center: types (data comes from the API) */
export type CallDirection = 'Inbound' | 'Outbound';
export type CallStatus = 'Completed' | 'Missed';

export interface CallRecord {
  id: string;
  phone: string;
  customer: string;
  direction: CallDirection;
  branch: string;
  telecaller: string;
  status: CallStatus;
  outcome: string;
  duration: string;
  recording: boolean;
  date: string;
}

/** Last 30 days summary (GET calls/summary) */
export interface CallSummary {
  total: number;
  inbound: number;
  outbound: number;
  answered: number;
  answerRate: number;
  missed: number;
  appointments: number;
  converted: number;
  followUps: number;
  avgTalk: string;
}
