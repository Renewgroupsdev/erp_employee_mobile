import { BranchStats } from './branchManager.types';
import { formatCurrency } from './branchManager.utils';
import { formatPercent } from './leadSources';

/** Shown when the API did not send a number */
const NONE = '—';

const money = (n?: number) => (n === undefined ? NONE : formatCurrency(n));
const count = (n?: number) => (n === undefined ? NONE : `${n}`);

/**
 * The six KPI cards, in screen order. Every number comes from the dashboard stats:
 * a missing number is "—" (nothing is made up).
 * `section` = the SectionDetail screen the card opens (same keys as before).
 */
export interface BranchInsights {
  collection: { value: string; caption: string; section: 'payment' };
  billed: { value: string; caption: string; section: 'bill' };
  /** chip = the small rounded percentage in the corner ("3%") */
  leads: { value: string; caption: string; chip: string | null };
  appointments: { value: string; caption: string };
  customers: { value: string; caption: string; section: 'walkIn' };
  stock: { value: string; caption: string; section: 'product' };
}

export const buildBranchInsights = (s: BranchStats): BranchInsights => {
  const converted = s.leadsConvertedPercent;

  return {
    collection: {
      value: formatCurrency(s.paymentCollected),
      caption: `${formatCurrency(s.paymentDue)} due`,
      section: 'payment',
    },
    billed: {
      value: money(s.billsAmount),
      caption: `${s.billsGenerated} ${s.billsGenerated === 1 ? 'bill' : 'bills'}`,
      section: 'bill',
    },
    leads: {
      value: count(s.leadsNew),
      caption: converted === undefined ? 'Conversion not available' : `${formatPercent(converted)} converted`,
      chip: converted === undefined ? null : `${Math.round(converted)}%`,
    },
    appointments: {
      value: count(s.appointmentsTotal),
      caption:
        s.appointmentsToday === undefined
          ? 'Total appointments'
          : `${s.appointmentsToday} scheduled today`,
    },
    customers: {
      value: count(s.walkInsNew),
      caption: `of ${s.walkInsToday} walk-ins`,
      section: 'walkIn',
    },
    stock: {
      value: money(s.stockValue),
      caption: 'At purchase price, on hand',
      section: 'product',
    },
  };
};
