import { BranchStats } from './branchManager.types';

/**
 * true  = numbers the dashboard API does not send yet are filled with SAMPLE values,
 *         so the new dashboard design can be seen. Real API values always win.
 * false = real data only: those cards show "—" and the charts show an empty state.
 * Set to false when the backend sends these fields (see the optional fields in BranchStats).
 */
export const USE_SAMPLE_DASHBOARD_DATA = true;

/** ISO date `days` from today (keeps the sample expiry dates realistic whenever the app runs) */
const isoDaysFromToday = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** SAMPLE values. Not real numbers. */
const SAMPLE: Partial<BranchStats> = {
  walkInsConverted: 6,
  walkInPayment: { amount: 48200, paidCount: 11 },
  callCenter: {
    calls: { total: 33, answered: 32, missed: 1, avgTalkSeconds: 53 },
    team: { available: 4, offline: 6, away: 1 },
  },
  stockAlerts: {
    value: 360,
    units: 3,
    products: 1,
    lowThreshold: 10,
    expiryWindowDays: 30,
    lowStock: [
      { id: 'l1', name: 'Syringe', location: 'Central Store', quantity: 0, min: 10 },
      { id: 'l2', name: 'Syringe', location: 'Bengaluru', quantity: 3, min: 10 },
    ],
    expiring: [
      {
        id: 'e1',
        name: 'Syringe',
        location: 'Bengaluru',
        batch: 'B-2026-0001-01',
        units: 3,
        expiryDate: isoDaysFromToday(-2),
      },
    ],
  },
  billsAmount: 9599,
  leadsNew: 58,
  leadsConvertedPercent: 3.4,
  appointmentsTotal: 2,
  appointmentsToday: 0,
  stockValue: 360,
  leadSources: [
    { name: 'Instagram', count: 36 },
    { name: 'Facebook', count: 12 },
    { name: 'Unknown', count: 10 },
  ],
  revenue: {
    series: [
      { label: 'Jun 26', income: 0, expense: 0 },
      { label: 'Jul 26', income: 0, expense: 0 },
      { label: 'Aug 26', income: 0, expense: 0 },
      { label: 'Sep 26', income: 0, expense: 0 },
      { label: 'Oct 26', income: 0, expense: 0 },
      { label: 'Nov 26', income: 4994, expense: 360 },
    ],
    totalIncome: { amount: 4994, count: 8 },
    totalExpense: { amount: 360, count: 2 },
    profitMargin: { percent: 92.8, count: 8 },
    toCollect: { amount: 4605, count: 3 },
  },
};

/** Stats with sample values for whatever the API did not send (when the switch is on) */
export const withSampleData = (stats: BranchStats): BranchStats =>
  USE_SAMPLE_DASHBOARD_DATA ? { ...SAMPLE, ...stats } : stats;

export const SAMPLE_DASHBOARD_DATA = SAMPLE;
