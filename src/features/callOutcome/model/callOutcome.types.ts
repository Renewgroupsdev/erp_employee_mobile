export type OutcomeIcon = 'follow_up' | 'appointment' | 'call_back' | 'wrong_number' | 'note';

/** One answer to "What happened on this call?" */
export interface CallOutcomeOption {
  key: string;
  label: string;
  icon?: OutcomeIcon | null;
  /** true = the user must also choose the date and time of the next contact */
  needsDate?: boolean | null;
}

/** How interested the lead is. Chosen together with the next date. */
export type LeadTemperature = 'general' | 'cool' | 'hot';

/** What the user has filled in so far. Kept on the phone, so nothing is lost when the app is closed. */
export interface CallDraft {
  outcome: string;
  notes: string;
  /** DD-MM-YYYY, '' = not chosen */
  date: string;
  /** HH:mm (24 hours), '' = not chosen */
  time: string;
  /** Not set = general */
  temperature?: LeadTemperature;
  /** Recordings the user added / took away (ids) */
  picked?: string[];
  removed?: string[];
}

export const EMPTY_DRAFT: CallDraft = { outcome: '', notes: '', date: '', time: '' };

/** The person to call. A lead and a follow-up both become this. */
export interface CallTarget {
  leadId: string;
  /** Only when the call was started from a follow-up */
  followUpId?: string;
  name: string;
  phone: string;
  status?: string;
  serviceCategory?: string;
  serviceRequest?: string;
  source?: string;
  branch?: string;
  enquiry?: string;
}

/** A call that has no answer yet */
export interface OpenCall {
  /** Made on the phone: the server uses it to save the same answer only once */
  clientId: string;
  target: CallTarget;
  /** ISO time the call button was tapped */
  calledAt: string;
  draft: CallDraft;
}

/** Body of POST calls/outcomes (the api helpers turn the keys into snake_case) */
export interface CallAnswer {
  clientId: string;
  leadId: string;
  followUpId: string | null;
  phone: string;
  outcome: string;
  notes: string;
  nextDate: string | null;
  /** Null when the outcome has no next date */
  leadTemperature: LeadTemperature | null;
  calledAt: string;
  answeredAt: string;
}
