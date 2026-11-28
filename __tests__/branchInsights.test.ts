import { DashboardResponse } from '../src/features/branchManager/model/branchManager.types';
import { buildBranchInsights } from '../src/features/branchManager/model/insights';
import {
  SAMPLE_DASHBOARD_DATA,
  USE_SAMPLE_DASHBOARD_DATA,
  withSampleData,
} from '../src/features/branchManager/model/sampleData';
import { mapDashboard } from '../src/features/branchManager/service/dashboardService';

/** The dashboard response the API sends today (no leads / appointments / stock / billed amount) */
const TODAY_RESPONSE: DashboardResponse = {
  success: true,
  message: 'OK',
  data: {
    date: '2026-11-26',
    staff: { total: 18, present: 15, on_leave: 2, late: 1 },
    walk_ins: { today: 42, new: 17, returning: 25, yesterday: 37 },
    bills: { generated: 36, pending: 4, cancelled: 1 },
    payments: { collected: 184500, cash: 42000, card: 61500, upi: 81000, due: 12800 },
    pending_approvals: 5,
    unread_notifications: 3,
  },
};

describe('KPI cards with the current API (no sample data)', () => {
  const insights = buildBranchInsights(mapDashboard(TODAY_RESPONSE).stats);

  it('shows the real collection with the due amount', () => {
    expect(insights.collection).toMatchObject({
      value: '₹1,84,500',
      caption: '₹12,800 due',
      section: 'payment',
    });
  });

  it('shows the real bill count and "—" for the amount the API does not send', () => {
    expect(insights.billed).toMatchObject({ value: '—', caption: '36 bills', section: 'bill' });
  });

  it('shows new customers from walk_ins.new', () => {
    expect(insights.customers).toMatchObject({
      value: '17',
      caption: 'of 42 walk-ins',
      section: 'walkIn',
    });
  });

  it('never invents numbers the API does not send', () => {
    expect(insights.leads).toEqual({ value: '—', caption: 'Conversion not available', chip: null });
    expect(insights.appointments).toEqual({ value: '—', caption: 'Total appointments' });
    expect(insights.stock).toMatchObject({ value: '—', section: 'product' });
  });
});

describe('KPI cards when the optional fields arrive', () => {
  const withExtras: DashboardResponse = {
    ...TODAY_RESPONSE,
    data: {
      ...TODAY_RESPONSE.data,
      bills: { ...TODAY_RESPONSE.data.bills, amount: 250000 },
      leads: { new: 58, converted_percent: 3.4 },
      appointments: { total: 2, today: 0 },
      stock: { value: 360 },
    },
  };
  const insights = buildBranchInsights(mapDashboard(withExtras).stats);

  it('fills every card', () => {
    expect(insights.billed.value).toBe('₹2,50,000');
    expect(insights.leads).toEqual({ value: '58', caption: '3.4% converted', chip: '3%' });
    expect(insights.appointments).toEqual({ value: '2', caption: '0 scheduled today' });
    expect(insights.stock).toMatchObject({ value: '₹360', caption: 'At purchase price, on hand' });
  });

  it('uses the singular for one bill', () => {
    const one = mapDashboard({
      ...TODAY_RESPONSE,
      data: { ...TODAY_RESPONSE.data, bills: { generated: 1, pending: 0, cancelled: 0 } },
    }).stats;
    expect(buildBranchInsights(one).billed.caption).toBe('1 bill');
  });
});

describe('sample data for fields the API does not send', () => {
  const stats = mapDashboard(TODAY_RESPONSE).stats;

  it('is on, and fills only the missing fields', () => {
    expect(USE_SAMPLE_DASHBOARD_DATA).toBe(true);
    const merged = withSampleData(stats);
    expect(merged.leadsNew).toBe(SAMPLE_DASHBOARD_DATA.leadsNew);
    expect(merged.revenue).toBe(SAMPLE_DASHBOARD_DATA.revenue);
    expect(merged.leadSources?.length).toBeGreaterThan(0);
  });

  it('never overrides what the API sent', () => {
    const real = { ...stats, leadsNew: 7, billsAmount: 123 };
    const merged = withSampleData(real);
    expect(merged.leadsNew).toBe(7);
    expect(merged.billsAmount).toBe(123);
    expect(merged.paymentCollected).toBe(184500);
  });
});
