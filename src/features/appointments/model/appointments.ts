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

/* ---------------- store (in memory, MOCK until the appointments endpoint exists) ---------------- */

const today = () => dateKey(new Date());
const inDays = (n: number) => dateKey(addDays(new Date(), n));

let items: Appointment[] = [
  { id: 'AP-00007', name: 'Anitha Rajan', phone: '9840012345', date: today(), time: '10:30', branch: 'Renew Madurai', doctor: 'Dr. Anitha', status: 'scheduled', payment: 'pending', treatment: 'Consultation', source: 'Instagram' },
  { id: 'AP-00006', name: 'Karthik S', phone: '9944455566', date: today(), time: '12:45', branch: 'Renew Madurai', doctor: 'Dr. Karthik', status: 'consultation', payment: 'pending', treatment: 'Hair consultation', source: 'Facebook' },
  { id: 'AP-00005', name: 'Divya Menon', phone: '9876501234', date: today(), time: '16:30', branch: 'Renew Chennai', doctor: 'Dr. Meena', status: 'scheduled', payment: 'pending', treatment: 'Consultation', source: 'Google' },
  { id: 'AP-00004', name: 'Mohammed Imran', phone: '9790098765', date: inDays(1), time: '11:15', branch: 'Renew Madurai', doctor: 'Dr. Anitha', status: 'scheduled', payment: 'pending', treatment: 'Consultation', source: 'Walk-in' },
  { id: 'AP-00003', name: 'Lakshmi Narayanan', phone: '9600123987', date: inDays(-1), time: '14:15', branch: 'Renew Bengaluru', doctor: 'Dr. Karthik', status: 'converted', payment: 'paid', amount: 12500, treatment: 'Skin treatment', source: 'Referral' },
  { id: 'AP-00002', name: 'Revathi P', phone: '9087654321', date: inDays(-2), time: '09:45', branch: 'Renew Chennai', doctor: 'Dr. Meena', status: 'cancelled', payment: 'pending', treatment: 'Consultation', source: 'Facebook' },
  { id: 'AP-00001', name: 'Suresh Kumar', phone: '9500776655', date: inDays(-3), time: '17:15', branch: 'Renew Madurai', doctor: 'Dr. Anitha', status: 'converted', payment: 'paid', amount: 12500, treatment: 'Skin treatment', source: 'Instagram' },
];
let nextNumber = 8;

const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const emit = () => listeners.forEach(l => l());

/** Read the list outside React (used by appointmentsService mock mode) */
export const getAppointments = () => items;

export const useAppointments = () => useSyncExternalStore(subscribe, () => items);

export const addAppointment = (input: Omit<Appointment, 'id' | 'status' | 'payment'>): Appointment => {
  const appointment: Appointment = { ...input, id: `AP-${pad(nextNumber++).padStart(5, '0')}`, status: 'scheduled', payment: 'pending' };
  items = [...items, appointment];
  emit();
  return appointment;
};

export const setAppointmentStatus = (id: string, status: AppointmentStatus) => {
  items = items.map(a => (a.id === id ? { ...a, status } : a));
  emit();
};

/** Slot is taken when a live (not cancelled) appointment of this branch uses the same date + time */
const isLive = (a: Appointment) => a.status !== 'cancelled';

export const doctorsFree = (list: readonly Appointment[], date: string, time: string) =>
  DOCTORS.filter(d => !list.some(a => isLive(a) && a.date === date && a.time === time && a.doctor === d));

export const isSlotFull = (list: readonly Appointment[], date: string, time: string) =>
  doctorsFree(list, date, time).length === 0;

/** A slot already in the past (only matters for today) */
export const isSlotPast = (date: string, time: string, now = new Date()) =>
  date === dateKey(now) && toMinutes(time) <= now.getHours() * 60 + now.getMinutes();

export const freeSlotsOf = (list: readonly Appointment[], date: string, period: Period) =>
  slotsOf(period).filter(t => !isSlotPast(date, t) && !isSlotFull(list, date, t));

export const sortByTime = (list: readonly Appointment[]) =>
  [...list].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
