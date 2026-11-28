import { DashboardResponse } from '../src/features/branchManager/model/branchManager.types';
import { buildCallCenter, formatDuration } from '../src/features/branchManager/model/callCenter';
import { SAMPLE_DASHBOARD_DATA, withSampleData } from '../src/features/branchManager/model/sampleData';
import { buildStockAlerts, daysUntil } from '../src/features/branchManager/model/stockAlerts';
import { buildWalkIns } from '../src/features/branchManager/model/walkIns';
import { mapDashboard } from '../src/features/branchManager/service/dashboardService';

/** The dashboard response the API sends today: none of the optional sections */
const TODAY_RESPONSE: DashboardResponse = {
  success: true,
  message: 'OK',
  data: {
    date: '2026-11-26',
    staff: { total: 18, present: 15, on_leave: 2, late: 1 },
    walk_ins: { today: 42, new: 17, returning: 25, yesterday: 37 },
    bills: { generated: 36, pending: 4, cancelled: 1 },
    payments: { collected: 184500, cash: 42000, card: 61500, upi: 81000, due: 12800 },
  },
};

const realStats = mapDashboard(TODAY_RESPONSE).stats;
const TODAY = new Date(2026, 10, 27); // 27 Nov 2026

describe('walk-in customers today', () => {
  it('uses the real API numbers and shows "—" for what is not sent', () => {
    const view = buildWalkIns(realStats);
    expect(view.total).toBe(42);
    expect(view.totalCaption).toBe('17 new • 25 regular');
    expect(view.converted).toEqual({ value: '—', percent: 0, caption: 'Conversion not available' });
    expect(view.payment).toEqual({ value: '—', caption: 'Not available' });
    expect(view.split).toMatchObject({ newPercent: 40, regularPercent: 60 });
  });

  it('computes conversion and shows the payment when the API sends them', () => {
    const response: DashboardResponse = {
      ...TODAY_RESPONSE,
      data: {
        ...TODAY_RESPONSE.data,
        walk_ins: {
          ...TODAY_RESPONSE.data.walk_ins,
          converted: 6,
          payment: { amount: 48200, paid_count: 1 },
        },
      },
    };
    const view = buildWalkIns(mapDashboard(response).stats);
    expect(view.converted).toEqual({ value: '6', percent: 14, caption: '14% conversion' });
    expect(view.payment).toEqual({ value: '₹48,200', caption: '1 paid walk-in' });
  });

  it('handles a day with no walk-ins', () => {
    const view = buildWalkIns({ ...realStats, walkInsToday: 0, walkInsNew: 0, walkInsReturning: 0 });
    expect(view.split).toMatchObject({ newPercent: 0, regularPercent: 0 });
    expect(view.totalCaption).toBe('0 new • 0 regular');
  });

  it('keeps the detail screens the tiles open', () => {
    expect(buildWalkIns(realStats).sections).toEqual({ total: 'walkIn', payment: 'payment' });
  });
});

describe('call center', () => {
  const view = buildCallCenter({
    calls: { total: 33, answered: 33, missed: 1, avgTalkSeconds: 53 },
    team: { available: 4, offline: 6, away: 1 },
  });

  it('shows the answer rate, counts and talk time', () => {
    expect(view).toMatchObject({
      answerRate: 100,
      rateLabel: '100%',
      answeredCaption: '33 of 33 calls',
      calls: '33',
      missed: '1',
      avgTalk: '0m 53s',
    });
  });

  it('counts available + away as online', () => {
    expect(view.team).toEqual({ online: 5, total: 11, available: 4, offline: 6, away: 1 });
  });

  it('handles no calls', () => {
    const empty = buildCallCenter({
      calls: { total: 0, answered: 0, missed: 0, avgTalkSeconds: 0 },
      team: { available: 0, offline: 0, away: 0 },
    });
    expect(empty.answerRate).toBe(0);
    expect(empty.team.total).toBe(0);
  });

  it('formats call durations', () => {
    expect(formatDuration(53)).toBe('0m 53s');
    expect(formatDuration(125)).toBe('2m 5s');
    expect(formatDuration(3700)).toBe('1h 1m');
    expect(formatDuration(-4)).toBe('0m 0s');
  });
});

describe('stock alerts (dynamic)', () => {
  it('hides the whole section when the API sends nothing', () => {
    expect(buildStockAlerts(undefined, TODAY)).toBeNull();
    expect(buildStockAlerts({}, TODAY)).toBeNull();
    expect(buildStockAlerts({ lowStock: [], expiring: [] }, TODAY)?.lowItems).toEqual([]);
  });

  it('shows only the parts that were sent', () => {
    const onlyValue = buildStockAlerts({ value: 360, units: 3, products: 1 }, TODAY);
    expect(onlyValue?.hero).toEqual({ value: '₹360', caption: '3 units • 1 product' });
    expect(onlyValue?.tiles).toEqual([]);
    expect(onlyValue?.lowItems).toEqual([]);
    expect(onlyValue?.expiringItems).toEqual([]);

    const onlyLow = buildStockAlerts(
      { lowStock: [{ id: 'a', name: 'Gloves', quantity: 4, min: 10 }], lowThreshold: 10 },
      TODAY,
    );
    expect(onlyLow?.hero).toBeNull();
    expect(onlyLow?.tiles).toEqual([
      { key: 'low', count: 1, label: 'Low stock', caption: 'below 10' },
    ]);
    expect(onlyLow?.expiringItems).toEqual([]);
  });

  it('hides a group whose list is empty but keeps its tile', () => {
    const view = buildStockAlerts({ value: 10, lowStock: [], expiring: [] }, TODAY);
    expect(view?.tiles.map(t => t.count)).toEqual([0, 0]);
    expect(view?.lowItems).toHaveLength(0);
    expect(view?.expiringItems).toHaveLength(0);
  });

  it('rates low-stock rows: out of stock, critical, low', () => {
    const view = buildStockAlerts(
      {
        lowStock: [
          { id: 'low', name: 'C', quantity: 8, min: 10 },
          { id: 'crit', name: 'B', quantity: 3, min: 10 },
          { id: 'out', name: 'A', quantity: 0, min: 10 },
        ],
      },
      TODAY,
    );
    // worst first
    expect(view?.lowItems.map(r => [r.id, r.statusLabel, r.tone, r.filled])).toEqual([
      ['out', 'Out of stock', 'red', 0],
      ['crit', 'Critical', 'orange', 3],
      ['low', 'Low', 'blue', 8],
    ]);
  });

  it('labels expiry relative to today, soonest first', () => {
    const view = buildStockAlerts(
      {
        expiring: [
          { id: 'later', name: 'Later', units: 1, expiryDate: '2026-12-20' },
          { id: 'past', name: 'Past', location: 'Bengaluru', batch: 'B-1', units: 3, expiryDate: '2026-11-25' },
          { id: 'today', name: 'Today', units: 2, expiryDate: '2026-11-27' },
          { id: 'soon', name: 'Soon', units: 2, expiryDate: '2026-12-01' },
        ],
      },
      TODAY,
    );
    expect(view?.expiringItems.map(r => [r.id, r.pillLabel, r.tone])).toEqual([
      ['past', 'Expired 2 days ago', 'red'],
      ['today', 'Expires today', 'red'],
      ['soon', 'Expires in 4 days', 'orange'],
      ['later', 'Expires in 23 days', 'blue'],
    ]);
    const past = view?.expiringItems[0];
    expect(past).toMatchObject({ month: 'NOV', day: '25', details: 'Bengaluru • B-1 • 3 units' });
  });

  it('counts days across month and year ends', () => {
    expect(daysUntil('2027-01-01', new Date(2026, 11, 31))).toBe(1);
    expect(daysUntil('2026-11-27', TODAY)).toBe(0);
    expect(daysUntil('2026-11-26', TODAY)).toBe(-1);
  });
});

describe('API mapping and sample data for the new sections', () => {
  it('maps call_center and stock_alerts from the proposed API shape', () => {
    const response: DashboardResponse = {
      ...TODAY_RESPONSE,
      data: {
        ...TODAY_RESPONSE.data,
        call_center: {
          calls: { total: 10, answered: 8, missed: 2, avg_talk_seconds: 61 },
          team: { available: 2, offline: 1, away: 0 },
        },
        stock_alerts: {
          value: 500,
          low_threshold: 5,
          expiry_window_days: 30,
          low_stock: [{ id: 'x', name: 'Mask', quantity: 1, min: 5 }],
          expiring: [{ id: 'y', name: 'Gel', units: 2, expiry_date: '2026-12-01' }],
        },
      },
    };
    const stats = mapDashboard(response).stats;
    expect(stats.callCenter?.calls).toEqual({ total: 10, answered: 8, missed: 2, avgTalkSeconds: 61 });
    expect(stats.stockAlerts?.lowThreshold).toBe(5);
    expect(stats.stockAlerts?.expiring?.[0]).toMatchObject({ name: 'Gel', expiryDate: '2026-12-01' });
  });

  it('the API sends none of them today, so the real stats have no extra sections', () => {
    expect(realStats.callCenter).toBeUndefined();
    expect(realStats.stockAlerts).toBeUndefined();
  });

  it('sample data fills all three sections and never overrides real numbers', () => {
    const merged = withSampleData(realStats);
    expect(merged.callCenter).toBe(SAMPLE_DASHBOARD_DATA.callCenter);
    expect(merged.stockAlerts).toBe(SAMPLE_DASHBOARD_DATA.stockAlerts);
    expect(merged.walkInsToday).toBe(42);
    expect(buildStockAlerts(merged.stockAlerts, new Date())?.lowItems).toHaveLength(2);
  });

  it('sample expiry is two days in the past, whenever the tests run', () => {
    const expiring = SAMPLE_DASHBOARD_DATA.stockAlerts?.expiring?.[0];
    expect(daysUntil(expiring?.expiryDate ?? '', new Date())).toBe(-2);
  });
});
