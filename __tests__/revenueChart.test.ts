import { BranchRevenue, DashboardResponse } from '../src/features/branchManager/model/branchManager.types';
import { formatCurrency } from '../src/features/branchManager/model/branchManager.utils';
import { buildLeadSources, formatPercent } from '../src/features/branchManager/model/leadSources';
import { buildRevenueMetrics } from '../src/features/branchManager/model/revenue';
import { SAMPLE_DASHBOARD_DATA } from '../src/features/branchManager/model/sampleData';
import { mapDashboard } from '../src/features/branchManager/service/dashboardService';
import {
  areaPath,
  buildKeyInsight,
  buildLineChart,
  compactAmount,
  niceMax,
  smoothPath,
} from '../src/features/dashboard/model/chart';
import { MOCK_TELECALLER_STATS } from '../src/features/telecaller/model/telecaller.mock';

const PAD = { left: 40, right: 10, top: 10, bottom: 20 };

/** Revenue data in the proposed API shape (the real API does not send it yet) */
const REVENUE_API = {
  series: [
    { label: 'Jun 26', income: 112000, expense: 78000 },
    { label: 'Jul 26', income: 128000, expense: 84000 },
    { label: 'Aug 26', income: 119000, expense: 91000 },
    { label: 'Sep 26', income: 146000, expense: 88000 },
    { label: 'Oct 26', income: 171000, expense: 102000 },
    { label: 'Nov 26', income: 184500, expense: 109000 },
  ],
  total_income: { amount: 184500, count: 36 },
  total_expense: { amount: 109000, count: 21 },
  profit_margin: { percent: 41, count: 36 },
  to_collect: { amount: 12800, count: 4 },
};

const RESPONSE: DashboardResponse = {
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

const withRevenue = mapDashboard({ ...RESPONSE, data: { ...RESPONSE.data, revenue: REVENUE_API } })
  .stats.revenue as BranchRevenue;

describe('revenue stat cards', () => {
  const metrics = buildRevenueMetrics(withRevenue);
  const cards = Object.fromEntries(metrics.map(m => [m.key, m]));

  it('maps the API shape', () => {
    expect(withRevenue.series).toHaveLength(6);
    expect(withRevenue.totalIncome).toEqual({ amount: 184500, count: 36 });
    expect(withRevenue.toCollect).toEqual({ amount: 12800, count: 4 });
  });

  it('has the four cards in order', () => {
    expect(metrics.map(m => m.key)).toEqual([
      'totalIncome',
      'totalExpense',
      'profitMargin',
      'toCollect',
    ]);
  });

  it('shows amounts, the net profit under the margin, and entry counts', () => {
    expect(cards.totalIncome).toMatchObject({ value: '₹1,84,500', caption: '36 entries' });
    expect(cards.totalExpense).toMatchObject({ value: '₹1,09,000', caption: '21 entries' });
    expect(cards.profitMargin).toMatchObject({ value: '41%', caption: 'Net ₹75,500' });
    expect(cards.toCollect).toMatchObject({ value: '₹12,800', caption: '4 entries' });
  });

  it('uses the singular for one entry', () => {
    const one = { ...withRevenue, toCollect: { amount: 500, count: 1 } };
    expect(buildRevenueMetrics(one).find(m => m.key === 'toCollect')?.caption).toBe('1 entry');
  });

  it('shows "—" everywhere when there is no revenue (nothing is made up)', () => {
    buildRevenueMetrics(undefined).forEach(m => {
      expect(m.value).toBe('—');
      expect(m.caption).toBe('—');
    });
  });

  it('the sample data is consistent: margin matches income and expense', () => {
    const { totalIncome, totalExpense, profitMargin } = SAMPLE_DASHBOARD_DATA.revenue as BranchRevenue;
    const margin = ((totalIncome.amount - totalExpense.amount) / totalIncome.amount) * 100;
    expect(profitMargin.percent).toBe(Math.round(margin * 10) / 10);
  });
});

describe('telecaller dashboard has no revenue data', () => {
  it('has no revenue field', () => {
    expect('revenue' in MOCK_TELECALLER_STATS).toBe(false);
  });
});

describe('key insight sentence', () => {
  const sample = (SAMPLE_DASHBOARD_DATA.revenue as BranchRevenue).series;

  it('says the latest month was the peak', () => {
    expect(buildKeyInsight(sample, 'income', formatCurrency)).toBe(
      'Nov 26 collections reached a peak of ₹4,994, the highest of the last 6 months.',
    );
  });

  it('uses "expenses" for the expense line', () => {
    expect(buildKeyInsight(sample, 'expense', formatCurrency)).toContain('expenses reached a peak of ₹360');
  });

  it('names the peak month when it was not the latest', () => {
    const series = [
      { label: 'Jan', income: 500, expense: 0 },
      { label: 'Feb', income: 100, expense: 0 },
    ];
    expect(buildKeyInsight(series, 'income', formatCurrency)).toBe(
      'Jan had the highest collections of the last 2 months: ₹500.',
    );
  });

  it('says nothing without data or when every value is 0', () => {
    expect(buildKeyInsight([], 'income', formatCurrency)).toBeNull();
    expect(buildKeyInsight([{ label: 'A', income: 0, expense: 0 }], 'income', formatCurrency)).toBeNull();
  });
});

describe('lead sources', () => {
  it('ranks sources and computes each share from the sample data', () => {
    const summary = buildLeadSources(SAMPLE_DASHBOARD_DATA.leadSources);
    expect(summary.total).toBe(58);
    expect(summary.rows.map(r => [r.name, r.count, r.percent])).toEqual([
      ['Instagram', 36, 62.1],
      ['Facebook', 12, 20.7],
      ['Unknown', 10, 17.2],
    ]);
  });

  it('sorts biggest first and ignores empty sources', () => {
    const summary = buildLeadSources([
      { name: 'Walk-in', count: 0 },
      { name: 'Referral', count: 1 },
      { name: 'Web', count: 3 },
    ]);
    expect(summary.rows.map(r => r.name)).toEqual(['Web', 'Referral']);
    expect(summary.total).toBe(4);
  });

  it('handles no leads', () => {
    expect(buildLeadSources([])).toEqual({ total: 0, rows: [] });
    expect(buildLeadSources(undefined)).toEqual({ total: 0, rows: [] });
  });

  it('formats percentages with at most one decimal', () => {
    expect(formatPercent(62.1)).toBe('62.1%');
    expect(formatPercent(20)).toBe('20%');
    expect(formatPercent(3.4)).toBe('3.4%');
  });
});

describe('chart labels', () => {
  it('shortens amounts for the axis and the tooltip', () => {
    expect(compactAmount(6000)).toBe('6K');
    expect(compactAmount(4994, true)).toBe('5.0K');
    expect(compactAmount(184500)).toBe('1.8L');
    expect(compactAmount(360)).toBe('360');
    expect(compactAmount(0)).toBe('0');
  });
});

describe('line chart geometry', () => {
  it('rounds the top of the axis up to a nice number', () => {
    expect(niceMax(184500)).toBe(200000);
    expect(niceMax(100)).toBe(100);
    expect(niceMax(101)).toBe(200);
    expect(niceMax(0)).toBe(1);
  });

  const chart = buildLineChart(withRevenue.series, 300, 160, PAD);

  it('draws one point per month on both lines', () => {
    expect(chart.income.points).toHaveLength(6);
    expect(chart.expense.points).toHaveLength(6);
    expect(chart.labels.map(l => l.label)).toEqual([
      'Jun 26',
      'Jul 26',
      'Aug 26',
      'Sep 26',
      'Oct 26',
      'Nov 26',
    ]);
  });

  it('spreads points across the drawing area, left to right', () => {
    expect(chart.income.points[0].x).toBe(PAD.left);
    expect(chart.income.points[5].x).toBe(300 - PAD.right);
  });

  it('puts higher values higher up (smaller y) and keeps income above expense', () => {
    const { income, expense } = chart;
    income.points.forEach((p, i) => expect(p.y).toBeLessThan(expense.points[i].y));
    expect(income.points[5].y).toBeLessThan(income.points[0].y);
  });

  it('keeps every point inside the chart', () => {
    [...chart.income.points, ...chart.expense.points].forEach(p => {
      expect(p.y).toBeGreaterThanOrEqual(PAD.top);
      expect(p.y).toBeLessThanOrEqual(chart.baseY);
    });
  });

  it('scales the axis to the selected line only (Income / Expense toggle)', () => {
    // Sample data: income peaks at 4,994 and expense at 360, very different scales
    const series = (SAMPLE_DASHBOARD_DATA.revenue as BranchRevenue).series;
    const both = buildLineChart(series, 300, 160, PAD);
    const incomeOnly = buildLineChart(series, 300, 160, PAD, 'income');
    const expenseOnly = buildLineChart(series, 300, 160, PAD, 'expense');
    expect(both.max).toBe(niceMax(4994));
    expect(incomeOnly.max).toBe(niceMax(4994));
    expect(expenseOnly.max).toBe(niceMax(360));
    expect(expenseOnly.max).toBeLessThan(both.max);
  });

  it('has grid lines from the top value down to 0 at the baseline', () => {
    expect(chart.ticks[0].value).toBe(chart.max);
    expect(chart.ticks[chart.ticks.length - 1]).toMatchObject({ value: 0, y: chart.baseY });
  });

  it('builds smooth paths and a closed area', () => {
    expect(chart.income.path.startsWith('M ')).toBe(true);
    expect(chart.income.path).toContain(' C ');
    expect(areaPath(chart.income.points, chart.baseY).endsWith('Z')).toBe(true);
  });

  it('handles an empty series and a single point', () => {
    expect(buildLineChart([], 300, 160, PAD).income.path).toBe('');
    expect(smoothPath([])).toBe('');
    const single = buildLineChart([{ label: 'Nov', income: 10, expense: 5 }], 300, 160, PAD);
    expect(single.income.points).toHaveLength(1);
    expect(single.income.path.startsWith('M ')).toBe(true);
    expect(areaPath(single.income.points, single.baseY)).toBe('');
  });

  it('does not break when every value is zero', () => {
    const zero = buildLineChart(
      [
        { label: 'A', income: 0, expense: 0 },
        { label: 'B', income: 0, expense: 0 },
      ],
      300,
      160,
      PAD,
    );
    expect(zero.max).toBe(1);
    expect(zero.income.points.every(p => Number.isFinite(p.y))).toBe(true);
  });
});
