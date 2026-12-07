/** Call Center: types and mock data (replace with API calls later) */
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

export const SAMPLE_CALLS: readonly CallRecord[] = [
  { id: 'OUT-20261204174402-TVQJ2', phone: '8745621445', customer: 'Test 1', direction: 'Outbound', branch: '-', telecaller: 'Thiru', status: 'Completed', outcome: 'not interested', duration: '00:06', recording: false, date: '04 Dec, 5:44 PM' },
  { id: 'OUT-20261124130832-NJAY2', phone: '9854564558', customer: 'Mohan', direction: 'Outbound', branch: 'Renew Madurai', telecaller: 'Sathya', status: 'Completed', outcome: 'follow up', duration: '00:17', recording: true, date: '24 Nov, 1:08 PM' },
  { id: 'OUT-20261124114824-NGK43', phone: '9854564558', customer: 'Mohan', direction: 'Outbound', branch: 'Renew Madurai', telecaller: 'sathya', status: 'Missed', outcome: 'follow up', duration: '01:12', recording: true, date: '24 Nov, 11:48 AM' },
  { id: 'OUT-20261124111042-9Z2WO', phone: '8667788636', customer: 'Unknown person', direction: 'Outbound', branch: '-', telecaller: 'sathya', status: 'Completed', outcome: 'follow up', duration: '00:14', recording: true, date: '24 Nov, 11:10 AM' },
  { id: 'OUT-20261121121916-E96ZP', phone: '7010247721', customer: 'Kowsika', direction: 'Outbound', branch: '-', telecaller: 'Sathya', status: 'Completed', outcome: 'converted', duration: '01:35', recording: true, date: '21 Nov, 12:19 PM' },
  { id: 'OUT-20261120174321-00ZM1', phone: '9790313483', customer: 'UMADEVI', direction: 'Outbound', branch: 'Renew Madurai', telecaller: 'Krishna shyamala', status: 'Completed', outcome: 'follow up', duration: '00:09', recording: false, date: '20 Nov, 5:43 PM' },
];

/** Last 30 days summary (matches the web Overview) */
export const CALL_SUMMARY = {
  total: 34,
  inbound: 0,
  outbound: 34,
  answered: 34,
  answerRate: 100,
  missed: 1,
  appointments: 0,
  converted: 1,
  followUps: 26,
  avgTalk: '00:52',
};

export interface CallAlert {
  id: string;
  title: string;
  message: string;
  time: string;
  callbackPhone: string;
  state: 'Open' | 'Acknowledged' | 'Resolved';
}
export const SAMPLE_ALERTS: readonly CallAlert[] = [
  { id: 'al1', title: 'Missed Incoming Call', message: 'Telecaller did not answer an incoming customer call. Caller: Mohan (8526707524). Telecaller: sathya.', time: '24 Nov, 11:49 AM', callbackPhone: '8526707524', state: 'Open' },
];

export interface Telecaller {
  id: string;
  name: string;
  phone: string;
  branch: string;
  online: boolean;
  currentCall: string;
  leads: number;
}
export const SAMPLE_TELECALLERS: readonly Telecaller[] = [
  { id: 't1', name: 'Gowri', phone: '8454154541', branch: 'Renew Madurai', online: false, currentCall: '-', leads: 0 },
  { id: 't2', name: 'Krishna shyamala', phone: '6545465484', branch: 'Renew Madurai', online: false, currentCall: '-', leads: 6 },
  { id: 't3', name: 'Pooja', phone: '8454544554', branch: 'Renew Madurai', online: false, currentCall: '-', leads: 35 },
  { id: 't4', name: 'sathya', phone: '8665654548', branch: 'Renew Madurai', online: false, currentCall: '-', leads: 2 },
  { id: 't5', name: 'Tamil Selvi', phone: '8545454544', branch: 'Renew Madurai', online: false, currentCall: '-', leads: 15 },
];
