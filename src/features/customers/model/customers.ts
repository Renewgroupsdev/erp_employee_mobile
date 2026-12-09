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
  treatment?: CurrentTreatment | null;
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

export type DateFilter = 'all' | 'week' | 'month' | 'older';
export const DATE_LABELS: Record<DateFilter, string> = {
  all: 'All Dates',
  week: 'Last 7 days',
  month: 'Last 30 days',
  older: 'Older than 30 days',
};

/* ---------------- helpers ---------------- */

const pad = (n: number) => `${n}`.padStart(2, '0');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-11-17" -> "17-Nov-2026"; missing / bad value -> "-" */
export const formatDate = (key?: string | null) => {
  const [y, m, d] = (key ?? '').slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) {
    return '-';
  }
  return `${pad(d)}-${MONTHS[m - 1]}-${y}`;
};

export const rupees = (n?: number | null) => {
  const v = Number(n);
  if (n === undefined || n === null || Number.isNaN(v)) {
    return '-';
  }
  return `₹${v.toLocaleString('en-IN', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
};

export const paymentOf = (c: Customer): PaymentStatus =>
  c.balanceAmount <= 0 ? 'paid' : c.balanceAmount >= c.totalAmount ? 'unpaid' : 'partial';

export const isTreatmentDone = (t?: CurrentTreatment | null) =>
  !t || !t.sittings?.length || t.sittings.every(x => x.status === 'completed');

/** Body of POST customers/{id}/treatments */
export interface TreatmentInput {
  customerId: string;
  treatment: string;
  sittings: number;
  amount: number;
  paid: number;
}
