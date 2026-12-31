/** Values and calculations behind the appraisal and bonus forms */
import { Employee } from './hr';

export const BONUS_TYPES = [
  { value: 'Performance', hint: 'Reward for results', icon: 'chart' },
  { value: 'Festival', hint: 'Diwali, Pongal, Eid...', icon: 'calendar' },
  { value: 'Retention', hint: 'Keep a key person', icon: 'check' },
  { value: 'Referral', hint: 'Brought in a hire', icon: 'users' },
  { value: 'Joining', hint: 'New joiner welcome', icon: 'building' },
];

export const RATINGS = ['Needs improvement', 'Below expectations', 'Meets expectations', 'Exceeds expectations', 'Outstanding'];

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-12" -> "December 2026" (other text is shown as it came) */
export const monthLabel = (value: string) => {
  const m = /^(\d{4})-(\d{2})$/.exec(value ?? '');
  return m ? `${MONTH_NAMES[Number(m[2]) - 1]} ${m[1]}` : value;
};

/** This month and the next 11, value "YYYY-MM" */
export const payMonths = (now = new Date()) =>
  Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const value = `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}`;
    return { value, label: monthLabel(value) };
  });

export interface Cycle {
  value: string;
  from: string;
  to: string;
  /** 1 April after the year ends */
  effective: string;
}

/** Financial years (April to March): the running one and the two before it */
export const cycles = (now = new Date()): Cycle[] => {
  const current = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return [current, current - 1, current - 2].map(y => ({
    value: `FY ${y}-${String((y + 1) % 100).padStart(2, '0')}`,
    from: `${y}-04-01`,
    to: `${y + 1}-03-31`,
    effective: `${y + 1}-04-01`,
  }));
};

/** Accepts "2026-03-05..." and "05 Mar 2026"; returns ISO or '' */
export const toIsoDate = (s?: string) => {
  if (!s) {
    return '';
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    return s.slice(0, 10);
  }
  const m = /^(\d{1,2}) ([A-Za-z]{3}) (\d{4})$/.exec(s);
  const month = m ? MONTH_NAMES.findIndex(n => n.startsWith(m[2])) + 1 : 0;
  return m && month ? `${m[3]}-${String(month).padStart(2, '0')}-${m[1].padStart(2, '0')}` : '';
};

/** Increment % suggested for 1..5 stars (the user can still type another value) */
export const INCREMENT_BY_RATING = [0, 3, 6, 10, 15];

export const salaryImpact = (gross: number | undefined, incrementPct: number) => {
  if (typeof gross !== 'number') {
    return null;
  }
  const revised = Math.round(gross * (1 + incrementPct / 100));
  return { current: gross, revised, monthly: revised - gross, annual: (revised - gross) * 12 };
};

export const employeeLabel = (e: Employee) => `${e.code} · ${e.name} - ${e.designation}`;

export interface BonusValues {
  type: string;
  amount: string;
  payMonth: string;
  reason: string;
}

export const newBonus = (): BonusValues => ({ type: 'Performance', amount: '', payMonth: payMonths()[0].value, reason: 'Performance bonus' });
