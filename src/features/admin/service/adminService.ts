import { BranchStats } from '../../branchManager/model/branchManager.types';
import { BranchDashboardData } from '../../branchManager/service/dashboardService';

/** Key of the dashboard data source that holds the Admin dashboard numbers */
export const ADMIN_STATS_SOURCE = 'adminStats';

/** ISO date `days` from today, so the sample expiry dates stay realistic */
const isoDaysFromToday = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/**
 * MOCK DATA for the Admin dashboard (company-wide sample numbers, NOT real).
 * Same shape as the Branch Manager data, so every Branch Manager widget works unchanged.
 * Replace `fetchStats` with a real endpoint call when the backend has one.
 */
const buildMockStats = (): BranchStats => ({
  staffTotal: 48,
  staffPresent: 41,
  staffOnLeave: 4,
  staffLate: 3,

  walkInsToday: 37,
  walkInsNew: 22,
  walkInsReturning: 15,
  walkInsYesterday: 31,
  walkInsConverted: 19,
  walkInPayment: { amount: 186400, paidCount: 29 },

  billsGenerated: 52,
  billsPending: 7,
  billsCancelled: 2,
  billsAmount: 238950,

  treatmentsDone: 34,
  treatmentsInProgress: 9,
  treatmentsScheduled: 21,

  productsSold: 63,
  productsLowStock: 8,
  productsOutOfStock: 2,

  paymentCollected: 214300,
  paymentCash: 61200,
  paymentCard: 74800,
  paymentUpi: 78300,
  paymentDue: 24650,

  leadsNew: 214,
  leadsConvertedPercent: 11.6,
  appointmentsTotal: 46,
  appointmentsToday: 18,
  stockValue: 1284000,
  leadSources: [
    { name: 'Instagram', count: 96 },
    { name: 'Facebook', count: 54 },
    { name: 'Google', count: 38 },
    { name: 'Walk-in referral', count: 26 },
  ],

  revenue: {
    series: [
      { label: 'Jun 26', income: 612000, expense: 418000 },
      { label: 'Jul 26', income: 655000, expense: 431000 },
      { label: 'Aug 26', income: 701000, expense: 452000 },
      { label: 'Sep 26', income: 688000, expense: 447000 },
      { label: 'Oct 26', income: 742000, expense: 470000 },
      { label: 'Nov 26', income: 796000, expense: 489000 },
    ],
    totalIncome: { amount: 4194000, count: 612 },
    totalExpense: { amount: 2707000, count: 148 },
    profitMargin: { percent: 35.4, count: 612 },
    toCollect: { amount: 94650, count: 17 },
  },

  callCenter: {
    calls: { total: 182, answered: 167, missed: 15, avgTalkSeconds: 74 },
    team: { available: 9, offline: 4, away: 3 },
  },

  stockAlerts: {
    value: 1284000,
    units: 4210,
    products: 126,
    lowThreshold: 10,
    expiryWindowDays: 30,
    lowStock: [
      { id: 'l1', name: 'Syringe', location: 'Central Store', quantity: 0, min: 10 },
      { id: 'l2', name: 'Face serum', location: 'Chennai', quantity: 4, min: 10 },
      { id: 'l3', name: 'Hair mask', location: 'Madurai', quantity: 6, min: 10 },
    ],
    expiring: [
      {
        id: 'e1',
        name: 'Vitamin C ampoule',
        location: 'Bengaluru',
        batch: 'B-2026-0114-02',
        units: 12,
        expiryDate: isoDaysFromToday(9),
      },
      {
        id: 'e2',
        name: 'Sunscreen SPF 50',
        location: 'Chennai',
        batch: 'B-2026-0098-01',
        units: 7,
        expiryDate: isoDaysFromToday(21),
      },
    ],
  },
});

export const AdminService = {
  /** Mock for now: resolves with sample data in the Branch Manager data shape */
  async fetchStats(_signal?: AbortSignal): Promise<BranchDashboardData> {
    return { stats: buildMockStats(), pendingApprovals: 12, unreadNotifications: 5 };
  },
};
