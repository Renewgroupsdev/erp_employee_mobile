export type FollowUpType = 'call' | 'visit' | 'whatsapp';
export type FollowUpState = 'pending' | 'completed' | 'appointment';

export interface FollowUp {
  id: string;
  /** The lead this follow-up belongs to. View / Edit open that lead. */
  leadId: string;
  name: string;
  phone: string;
  source: string;
  serviceCategory: string;
  branch: string;
  telecaller: string;
  type: FollowUpType;
  state: FollowUpState;
  /** How many follow-ups were already done for this lead */
  count: number;
  /** ISO date-time of the next / planned follow-up (none when never scheduled) */
  date?: string;
}

/** The numbers on the five cards at the top */
export interface FollowUpStats {
  /** Different leads in the follow-up queue */
  totalLeads: number;
  total: number;
  dueToday: number;
  completed: number;
  appointments: number;
}

/** Dropdown lists for the filter chips (from the follow-ups list response) */
export interface FollowUpOptions {
  sources: string[];
  branches: string[];
  telecallers: string[];
}

export type FollowUpDateFilter = 'all' | 'today' | 'week' | 'month';

export interface FollowUpFilters {
  query: string;
  /** '' = all */
  state: '' | FollowUpState;
  type: '' | FollowUpType;
  source: string;
  branch: string;
  telecaller: string;
  date: FollowUpDateFilter;
}

export const EMPTY_FOLLOW_UP_FILTERS: FollowUpFilters = {
  query: '',
  state: '',
  type: '',
  source: '',
  branch: '',
  telecaller: '',
  date: 'all',
};

export const FOLLOW_UP_TYPE_LABELS: Record<FollowUpType, string> = {
  call: 'Call',
  visit: 'Visit',
  whatsapp: 'WhatsApp',
};

export const FOLLOW_UP_STATE_LABELS: Record<FollowUpState, string> = {
  pending: 'Pending',
  completed: 'Completed',
  appointment: 'Appointment',
};

export const FOLLOW_UP_DATE_LABELS: Record<FollowUpDateFilter, string> = {
  all: 'All Dates',
  today: 'Today',
  week: 'Next 7 days',
  month: 'Next 30 days',
};

/** One call note written by a telecaller */
export interface CallNote {
  id: string;
  author: string;
  /** ISO date-time */
  at: string;
  text: string;
}

/** A follow-up with the lead's details and call notes (the View screen) */
export interface FollowUpDetail extends FollowUp {
  /** Lead status text, e.g. "Contacted" */
  leadStatus: string;
  gender?: 'male' | 'female' | 'other';
  serviceRequest?: string;
  notes: CallNote[];
}
