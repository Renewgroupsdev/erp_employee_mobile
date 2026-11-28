export type LeadStatus = 'new' | 'contacted' | 'followUp' | 'converted' | 'lost';
export type LeadGender = 'male' | 'female' | 'other';
export type LeadBelongsTo = 'branch' | 'franchise';

export interface Lead {
  id: string;
  name: string;
  phone: string;
  pincode?: string;
  source: string;
  gender: LeadGender;
  serviceCategory: string;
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
}

export interface LeadStats {
  total: number;
  followUpsToday: number;
  overdue: number;
  notContacted: number;
  /** percent */
  conversionRate: number;
}

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: 'New lead',
  contacted: 'Contacted',
  followUp: 'Follow-up',
  converted: 'Converted',
  lost: 'Lost',
};

export const LEAD_SOURCES = ['Instagram', 'Facebook', 'Google', 'Walk-in', 'Referral', 'Other'] as const;

export const LEAD_SERVICES = ['Hair', 'Skin', 'Laser', 'Weight loss', 'Other'] as const;

export const LEAD_BRANCHES = ['Renew Madurai', 'Renew Chennai', 'Renew Bengaluru'] as const;

export const LEAD_TELECALLERS = ['Unassigned', 'Priya', 'Arun', 'Meena'] as const;
