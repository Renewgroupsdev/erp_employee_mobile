export type LeadStatus = 'new' | 'contacted' | 'followUp' | 'converted' | 'lost';
export type LeadGender = 'male' | 'female' | 'other';
export type LeadBelongsTo = 'branch' | 'franchise';

export interface Lead {
  id: string;
  name: string;
  phone: string;
  pincode?: string;
  source: string;
  gender?: LeadGender;
  serviceCategory: string;
  serviceRequest?: string;
  status: LeadStatus;
  belongsTo: LeadBelongsTo;
  branch: string;
  telecaller: string;
  address?: string;
  reason?: string;
  /** ISO time the lead was created */
  createdAt: string;
  /** ISO time of the next follow-up (if any) */
  nextFollowUp?: string;
  /** true once somebody has called the lead */
  contacted: boolean;
  /** Row actions the server allows for this role (data.items[].actions) */
  canEdit: boolean;
  canDelete: boolean;
}

/** The numbers on the five cards at the top */
export interface LeadStats {
  total: number;
  followUpsToday: number;
  overdue: number;
  notContacted: number;
  /** percent */
  conversionRate: number;
}

/** What the Add / Edit form sends (the service turns it into a Lead) */
export interface LeadForm {
  name: string;
  phone: string;
  pincode: string;
  source: string;
  gender: LeadGender | '';
  serviceCategory: string;
  status: LeadStatus;
  belongsTo: LeadBelongsTo;
  branch: string;
  telecaller: string;
  address: string;
  reason: string;
}

export type LeadDateFilter = 'all' | 'today' | 'week' | 'month';

export interface LeadFilters {
  query: string;
  /** '' = all */
  status: LeadStatus | '';
  /** '' = all */
  source: string;
  branch: string;
  telecaller: string;
  date: LeadDateFilter;
}

export const EMPTY_FILTERS: LeadFilters = {
  query: '',
  status: '',
  source: '',
  branch: '',
  telecaller: '',
  date: 'all',
};

/** Dropdown lists of the form and the filters (served by GET leads/options once the API exists) */
export interface LeadOptions {
  sources: string[];
  services: string[];
  branches: string[];
  telecallers: string[];
}

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: 'New Lead',
  contacted: 'Contacted',
  followUp: 'Follow-up',
  converted: 'Converted',
  lost: 'Lost',
};

export const LEAD_DATE_LABELS: Record<LeadDateFilter, string> = {
  all: 'All Dates',
  today: 'Today',
  week: 'Last 7 days',
  month: 'Last 30 days',
};
