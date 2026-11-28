import { BranchStats } from './branchManager.types';
import { formatCurrency } from './branchManager.utils';

const NONE = '—';

const percentOf = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 100) : 0;

export interface WalkInsView {
  total: number;
  /** "17 new • 25 regular" */
  totalCaption: string;
  converted: { value: string; percent: number; caption: string };
  payment: { value: string; caption: string };
  /** New vs regular share of today's walk-ins, as whole percents */
  split: { newCount: number; regularCount: number; newPercent: number; regularPercent: number };
  /** Which SectionDetail screens the tiles open (same keys as before) */
  sections: { total: 'walkIn'; payment: 'payment' };
}

/**
 * "Walk-in customers today". Total / new / regular are in the dashboard API today;
 * converted and payment received are optional (shown as "—" until sent).
 */
export const buildWalkIns = (s: BranchStats): WalkInsView => {
  const total = s.walkInsToday;
  const converted = s.walkInsConverted;
  const percent = converted === undefined ? 0 : percentOf(converted, total);
  const payment = s.walkInPayment;

  return {
    total,
    totalCaption: `${s.walkInsNew} new • ${s.walkInsReturning} regular`,
    converted: {
      value: converted === undefined ? NONE : `${converted}`,
      percent,
      caption: converted === undefined ? 'Conversion not available' : `${percent}% conversion`,
    },
    payment: {
      value: payment ? formatCurrency(payment.amount) : NONE,
      caption: payment
        ? `${payment.paidCount} paid walk-in${payment.paidCount === 1 ? '' : 's'}`
        : 'Not available',
    },
    split: {
      newCount: s.walkInsNew,
      regularCount: s.walkInsReturning,
      newPercent: percentOf(s.walkInsNew, total),
      regularPercent: percentOf(s.walkInsReturning, total),
    },
    sections: { total: 'walkIn', payment: 'payment' },
  };
};
