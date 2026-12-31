import { parseDmy } from '../../../shared/ui/DatePickerSheet';
import type { Tint } from '../../../shared/ui/tint';
import type { FollowUp } from '../../followUps/model/followUps.types';
import { Lead, LEAD_STATUS_LABELS } from '../../leads/model/leads.types';
import { CallAnswer, CallDraft, CallOutcomeOption, CallTarget, LeadTemperature, OpenCall } from './callOutcome.types';

/** Used until GET calls/outcomes answers, and when it cannot be reached. The same list as the website. */
export const DEFAULT_OUTCOMES: readonly CallOutcomeOption[] = [
  { key: 'interested_follow_up', label: 'Interested - Follow-up', icon: 'follow_up', needsDate: true },
  { key: 'appointment_booking', label: 'Appointment Booking', icon: 'appointment', needsDate: true },
  { key: 'busy_call_back', label: 'Busy - Call Back Later', icon: 'call_back', needsDate: true },
  { key: 'not_interested', label: 'Not Interested', icon: 'note' },
  { key: 'wrong_number', label: 'Wrong Number', icon: 'wrong_number' },
  { key: 'general_enquiry', label: 'General Enquiry', icon: 'note' },
  { key: 'complaint', label: 'Complaint', icon: 'note' },
  { key: 'price_enquiry', label: 'Price Enquiry - Send Details', icon: 'follow_up', needsDate: true },
  { key: 'out_of_service_area', label: 'Out of Service Area', icon: 'note' },
];

export const TEMPERATURES: readonly { key: LeadTemperature; label: string; tint: Tint }[] = [
  { key: 'general', label: 'General', tint: 'primary' },
  { key: 'cool', label: 'Cool', tint: 'blue' },
  { key: 'hot', label: 'Hot', tint: 'orange' },
];

export const temperatureOf = (d: CallDraft): LeadTemperature => d.temperature ?? 'general';

export const leadTarget = (l: Lead): CallTarget => ({
  leadId: l.id,
  name: l.name,
  phone: l.phone,
  status: LEAD_STATUS_LABELS[l.status] ?? l.status,
  serviceCategory: l.serviceCategory,
  serviceRequest: l.serviceRequest,
  source: l.source,
  branch: l.branch,
  enquiry: l.reason,
});

/** The list row and the details screen both have these fields; the details add status and request */
export const followUpTarget = (f: FollowUp & { leadStatus?: string; serviceRequest?: string }): CallTarget => ({
  leadId: f.leadId,
  followUpId: f.id,
  name: f.name,
  phone: f.phone,
  status: f.leadStatus,
  serviceCategory: f.serviceCategory,
  serviceRequest: f.serviceRequest,
  source: f.source,
  branch: f.branch,
});

/** Null = date or time is missing */
export const nextDateOf = (d: CallDraft): Date | null => {
  const day = parseDmy(d.date);
  const time = /^(\d{2}):(\d{2})$/.exec(d.time);
  return day && time ? new Date(day.getFullYear(), day.getMonth(), day.getDate(), Number(time[1]), Number(time[2])) : null;
};

export type CallFormErrors = Partial<Record<'outcome' | 'date' | 'notes', string>>;

/** Every field that is still missing, with a sentence for the user */
export const fieldErrors = (d: CallDraft, option: CallOutcomeOption | undefined, now = new Date()): CallFormErrors => {
  const errors: CallFormErrors = {};
  if (!option) {
    errors.outcome = 'Choose what happened on this call.';
  }
  if (option?.needsDate) {
    const next = nextDateOf(d);
    if (!next || next <= now) {
      errors.date = next ? 'The next date and time must be in the future.' : 'Choose the next date and time.';
    }
  }
  if (!d.notes.trim()) {
    errors.notes = 'Write the notes of this call.';
  }
  return errors;
};

/** The first thing still missing. Null = the answer can be saved. */
export const missingIn = (d: CallDraft, option: CallOutcomeOption | undefined, now = new Date()): string | null => {
  const e = fieldErrors(d, option, now);
  return e.outcome ?? e.date ?? e.notes ?? null;
};

export const toAnswer = (call: OpenCall, option: CallOutcomeOption, now = new Date()): CallAnswer => ({
  clientId: call.clientId,
  leadId: call.target.leadId,
  followUpId: call.target.followUpId ?? null,
  phone: call.target.phone,
  outcome: option.key,
  notes: call.draft.notes.trim(),
  nextDate: option.needsDate ? nextDateOf(call.draft)?.toISOString() ?? null : null,
  leadTemperature: option.needsDate ? temperatureOf(call.draft) : null,
  calledAt: call.calledAt,
  answeredAt: now.toISOString(),
});

const pad = (n: number) => String(n).padStart(2, '0');

/** "14:30" -> "2:30 PM" */
export const timeLabel = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`;
};

/** Every half hour from 8:00 AM to 9:00 PM */
export const TIME_OPTIONS = Array.from({ length: 27 }, (_, i) => {
  const value = `${pad(8 + Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`;
  return { value, label: timeLabel(value) };
});
