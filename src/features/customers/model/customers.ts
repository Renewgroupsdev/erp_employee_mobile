import { useSyncExternalStore } from 'react';

import { Tint } from '../../../shared/ui/tint';

export type CustomerStatus = 'active' | 'inactive';
export type Segment = 'new' | 'regular' | 'vip';
export type PaymentStatus = 'paid' | 'partial' | 'unpaid';

export type SittingStatus = 'completed' | 'missed' | 'upcoming';

export interface Sitting {
  no: number;
  /** Local date, "YYYY-MM-DD" */
  date: string;
  /** Shown as text, e.g. "11:00 AM" */
  time: string;
  status: SittingStatus;
  /** Who did it (completed sittings) */
  doctor?: string;
}

/** The course the customer is on now */
export interface CurrentTreatment {
  name: string;
  sittings: Sitting[];
  paid: number;
  total: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  gender?: 'male' | 'female' | 'other';
  age?: number;
  address?: string;
  pincode?: string;
  treatment?: CurrentTreatment;
  branch: string;
  segment: Segment;
  preferredService: string;
  /** Local date, "YYYY-MM-DD" */
  joined: string;
  visits: number;
  /** Local date, "YYYY-MM-DD" */
  lastVisit: string;
  totalAmount: number;
  balanceAmount: number;
  status: CustomerStatus;
}

export const STATUS_LABELS: Record<CustomerStatus, string> = { active: 'Active', inactive: 'Inactive' };
export const SEGMENT_LABELS: Record<Segment, string> = { new: 'New', regular: 'Regular', vip: 'VIP' };
export const PAYMENT_LABELS: Record<PaymentStatus, string> = { paid: 'Paid', partial: 'Partially Paid', unpaid: 'Unpaid' };
export const PAYMENT_TINT: Record<PaymentStatus, Tint> = { paid: 'green', partial: 'orange', unpaid: 'pink' };

export const BRANCHES = ['Madurai Renew +', 'Chennai Renew +', 'Bengaluru Renew +'] as const;
export const SERVICES = ['Hair treatment', 'Skin treatment', 'Slimming', 'Laser', 'Consultation'] as const;

export type DateFilter = 'all' | 'week' | 'month' | 'older';
export const DATE_LABELS: Record<DateFilter, string> = {
  all: 'All Dates',
  week: 'Last 7 days',
  month: 'Last 30 days',
  older: 'Older than 30 days',
};

/* ---------------- helpers ---------------- */

const pad = (n: number) => `${n}`.padStart(2, '0');
export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dateKey(d);
};

const daysAhead = (n: number) => daysAgo(-n);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-11-17" -> "17-Nov-2026" */
export const formatDate = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return `${pad(d)}-${MONTHS[m - 1]}-${y}`;
};

export const rupees = (n: number) =>
  `₹${n.toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

export const paymentOf = (c: Customer): PaymentStatus =>
  c.balanceAmount <= 0 ? 'paid' : c.balanceAmount >= c.totalAmount ? 'unpaid' : 'partial';

export const inDateFilter = (lastVisit: string, f: DateFilter) => {
  switch (f) {
    case 'week':
      return lastVisit >= daysAgo(7);
    case 'month':
      return lastVisit >= daysAgo(30);
    case 'older':
      return lastVisit < daysAgo(30);
    default:
      return true;
  }
};

export const isThisMonth = (key: string) => key.slice(0, 7) === dateKey(new Date()).slice(0, 7);

/* ---------------- store (in memory, MOCK until the customers endpoint exists) ---------------- */

let items: Customer[] = [
  { id: 'CUST00001', name: 'S. Pandiyan', phone: '9786188375', email: 'pandiyan@example.com', gender: 'male', age: 30, address: 'Madurai', pincode: '625019',
    treatment: {
      name: 'Advanced PRP treatment', paid: 2000, total: 6726,
      sittings: [
        { no: 1, date: daysAgo(18), time: '11:00 AM', status: 'completed', doctor: 'Lokesh' },
        { no: 2, date: daysAgo(11), time: '11:00 AM', status: 'missed' },
        { no: 3, date: daysAgo(4), time: '11:00 AM', status: 'missed' },
        { no: 4, date: daysAhead(3), time: '11:00 AM', status: 'upcoming' },
        { no: 5, date: daysAhead(10), time: '11:00 AM', status: 'upcoming' },
      ],
    }, branch: 'Madurai Renew +', segment: 'regular', preferredService: 'Hair treatment', joined: daysAgo(40), visits: 2, lastVisit: daysAgo(18), totalAmount: 6726, balanceAmount: 4726, status: 'active' },
  { id: 'CUST00002', name: 'Sangu Servai', phone: '9942224100', branch: 'Madurai Renew +', segment: 'vip', preferredService: 'Skin treatment', joined: daysAgo(35), visits: 1, lastVisit: daysAgo(18), totalAmount: 3632.04, balanceAmount: 2132.04, status: 'active' },
  { id: 'CUST00003', name: 'Anitha Rajan', phone: '9840012345', email: 'anitha@example.com', branch: 'Chennai Renew +', segment: 'regular', preferredService: 'Slimming', joined: daysAgo(90), visits: 5, lastVisit: daysAgo(4), totalAmount: 24500, balanceAmount: 0, status: 'active' },
  { id: 'CUST00004', name: 'Karthik S', phone: '9944455566', branch: 'Bengaluru Renew +', segment: 'new', preferredService: 'Consultation', joined: daysAgo(3), visits: 1, lastVisit: daysAgo(3), totalAmount: 1500, balanceAmount: 1500, status: 'active' },
  { id: 'CUST00005', name: 'Revathi P', phone: '9087654321', branch: 'Chennai Renew +', segment: 'regular', preferredService: 'Laser', joined: daysAgo(200), visits: 3, lastVisit: daysAgo(75), totalAmount: 18000, balanceAmount: 0, status: 'inactive' },
];
let nextNumber = 6;

const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const emit = () => listeners.forEach(l => l());

/** Read the list outside React (used by customersService mock mode) */
export const getCustomers = () => items;

export const useCustomers = () => useSyncExternalStore(subscribe, () => items);

export const isTreatmentDone = (t?: CurrentTreatment) => !t || t.sittings.every(x => x.status === 'completed');

/** Finds a customer by ID (CUST00004) or 10-digit mobile number */
export const findCustomer = (list: readonly Customer[], query: string) => {
  const q = query.trim().toUpperCase();
  return q ? list.find(c => c.id === q || c.phone === q) : undefined;
};

export interface TreatmentInput {
  customerId: string;
  treatment: string;
  sittings: number;
  amount: number;
  paid: number;
}

/** Starts a course: sitting 1 is today (completed), the rest follow weekly. Bill adds to total and balance. */
export const startTreatment = (t: TreatmentInput) => {
  items = items.map(c => {
    if (c.id !== t.customerId) {
      return c;
    }
    const sittings: Sitting[] = Array.from({ length: t.sittings }, (_, i) => ({
      no: i + 1,
      date: daysAhead(i * 7),
      time: '11:00 AM',
      status: i === 0 ? 'completed' : 'upcoming',
      doctor: i === 0 ? 'Duty doctor' : undefined,
    }));
    return {
      ...c,
      treatment: { name: t.treatment, sittings, paid: t.paid, total: t.amount },
      visits: c.visits + 1,
      lastVisit: dateKey(new Date()),
      totalAmount: c.totalAmount + t.amount,
      balanceAmount: c.balanceAmount + Math.max(t.amount - t.paid, 0),
      preferredService: t.treatment,
      status: 'active',
    };
  });
  emit();
};

/** Moves a missed or upcoming sitting to a new day (it becomes upcoming) */
export const rescheduleSitting = (customerId: string, no: number, date: string) => {
  items = items.map(c =>
    c.id === customerId && c.treatment
      ? {
          ...c,
          treatment: {
            ...c.treatment,
            sittings: c.treatment.sittings.map(x => (x.no === no ? { ...x, date, status: 'upcoming' as const } : x)),
          },
        }
      : c,
  );
  emit();
};

/** A consultation with no bill (Nill Card): counts as a visit */
export const confirmNillCard = (customerId: string) => {
  items = items.map(c => (c.id === customerId ? { ...c, visits: c.visits + 1, lastVisit: dateKey(new Date()), status: 'active' } : c));
  emit();
};

export const nextCustomerId = () => `CUST${pad(nextNumber).padStart(5, '0')}`;
