import { useSyncExternalStore } from 'react';

import { Tint } from '../../../shared/ui/tint';

export type AppointmentStatus = 'scheduled' | 'consultation' | 'awaitingTerms' | 'converted' | 'cancelled';
export type Payment = 'pending' | 'paid';
export type Gender = 'male' | 'female' | 'other';
export type Period = 'morning' | 'afternoon' | 'evening';

export interface Appointment {
  id: string;
  name: string;
  phone: string;
  email?: string;
  gender?: Gender;
  age?: string;
  address?: string;
  pincode?: string;
  source?: string;
  /** Local date, "YYYY-MM-DD" */
  date: string;
  /** 24-hour time, "HH:mm" */
  time: string;
  branch: string;
  doctor: string;
  notes?: string;
  /** What the visit is for, e.g. "Hair consultation" */
  treatment?: string;
  /** Bill amount in rupees (set after the consultation) */
  amount?: number;
  payment: Payment;
  status: AppointmentStatus;
}

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  scheduled: 'Scheduled',
  consultation: 'Consultation',
  awaitingTerms: 'Awaiting terms',
  converted: 'Converted',
  cancelled: 'Cancelled',
};

export const STATUS_TINT: Record<AppointmentStatus, Tint> = {
  scheduled: 'blue',
  consultation: 'orange',
  awaitingTerms: 'purple',
  converted: 'green',
  cancelled: 'pink',
};

export const BRANCHES = ['Renew Madurai', 'Renew Chennai', 'Renew Bengaluru'] as const;
export const FRANCHISES = ['Renew Salem', 'Renew Trichy'] as const;
export const DOCTORS = ['Dr. Anitha', 'Dr. Karthik', 'Dr. Meena'] as const;
export const SOURCES = ['Instagram', 'Facebook', 'Google', 'Walk-in', 'Referral', 'Other'] as const;

/** Each visit takes 45 minutes */
export const SLOT_MINUTES = 45;

export const PERIODS: { key: Period; label: string; range: string; from: number; to: number }[] = [
  { key: 'morning', label: 'Morning', range: '9 AM - 12 PM', from: 9 * 60, to: 12 * 60 },
  { key: 'afternoon', label: 'Afternoon', range: '12 - 4 PM', from: 12 * 60, to: 16 * 60 },
  { key: 'evening', label: 'Evening', range: 'After 4 PM', from: 16 * 60, to: 19 * 60 },
];

/* ---------------- dates and times ---------------- */

const pad = (n: number) => `${n}`.padStart(2, '0');

export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const fromKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (d: Date, days: number) => {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
};

export const startOfWeek = (d: Date) => addDays(d, -d.getDay()); // week starts on Sunday

const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

const toTime = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

/** "13:30" -> "1:30 PM" */
export const formatTime = (time: string) => {
  const minutes = toMinutes(time);
  const h = Math.floor(minutes / 60);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 === 0 ? 12 : h % 12}:${pad(minutes % 60)} ${suffix}`;
};

/** All slot start times of a period ("12:00", "12:45", ...) */
export const slotsOf = (period: Period) => {
  const p = PERIODS.find(x => x.key === period)!;
  const out: string[] = [];
  for (let t = p.from; t + SLOT_MINUTES <= p.to; t += SLOT_MINUTES) {
    out.push(toTime(t));
  }
  return out;
};

/** One option of a select field of GET appointments/form */
export interface FormOption {
  value: string;
  label: string;
}
export interface AppointmentFormOptions {
  branches: FormOption[];
  doctors: FormOption[];
  sources: FormOption[];
}

/** A doctor is busy when a live (not cancelled) appointment uses the same date + time */
const isLive = (a: Appointment) => a.status !== 'cancelled';

export const doctorsFree = (list: readonly Appointment[], date: string, time: string, doctors: readonly string[]) =>
  doctors.filter(d => !list.some(a => isLive(a) && a.date === date && a.time === time && a.doctor === d));

/** Full only when the doctor list is known and every doctor is taken */
export const isSlotFull = (list: readonly Appointment[], date: string, time: string, doctors: readonly string[]) =>
  doctors.length > 0 && doctorsFree(list, date, time, doctors).length === 0;

/** A slot already in the past (only matters for today) */
export const isSlotPast = (date: string, time: string, now = new Date()) =>
  date === dateKey(now) && toMinutes(time) <= now.getHours() * 60 + now.getMinutes();

export const freeSlotsOf = (list: readonly Appointment[], date: string, period: Period, doctors: readonly string[]) =>
  slotsOf(period).filter(t => !isSlotPast(date, t) && !isSlotFull(list, date, t, doctors));

export const sortByTime = (list: readonly Appointment[]) =>
  [...list].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
