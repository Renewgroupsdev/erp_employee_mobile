/** One point of the income / expense chart */
export interface RevenuePoint {
  /** X axis label, e.g. "Nov" */
  label: string;
  income: number;
  expense: number;
}

export interface Pt {
  x: number;
  y: number;
}

export interface ChartPadding {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface LineChartGeometry {
  max: number;
  /** Horizontal grid lines, top to bottom */
  ticks: { value: number; y: number }[];
  /** X axis labels */
  labels: { label: string; x: number }[];
  income: { points: Pt[]; path: string };
  expense: { points: Pt[]; path: string };
  /** y of the baseline (value 0) */
  baseY: number;
}

/**
 * Short amount for chart labels: 5000 -> "5K", 184500 -> "1.8L" (axis, no trailing .0)
 * or keepDecimal: 5000 -> "5.0K" (tooltip).
 */
export const compactAmount = (value: number, keepDecimal = false): string => {
  const fmt = (n: number, unit: string) => {
    const s = n.toFixed(1);
    return `${keepDecimal ? s : s.replace(/\.0$/, '')}${unit}`;
  };
  if (value >= 10000000) return fmt(value / 10000000, 'Cr');
  if (value >= 100000) return fmt(value / 100000, 'L');
  if (value >= 1000) return fmt(value / 1000, 'K');
  return `${Math.round(value)}`;
};

export type RevenueMode = 'income' | 'expense';

/**
 * One sentence about the peak of the selected line, from the data (nothing invented):
 * "Nov 26 collections reached a peak of ₹4,994, the highest of the last 6 months."
 * Returns null when there is no data or every value is 0.
 */
export const buildKeyInsight = (
  series: readonly RevenuePoint[],
  mode: RevenueMode,
  formatAmount: (n: number) => string,
): string | null => {
  if (series.length === 0) {
    return null;
  }
  const values = series.map(p => (mode === 'income' ? p.income : p.expense));
  const peak = Math.max(...values);
  if (!(peak > 0)) {
    return null;
  }
  const index = values.indexOf(peak);
  const noun = mode === 'income' ? 'collections' : 'expenses';
  const label = series[index].label;
  if (index === series.length - 1) {
    return `${label} ${noun} reached a peak of ${formatAmount(peak)}, the highest of the last ${series.length} months.`;
  }
  return `${label} had the highest ${noun} of the last ${series.length} months: ${formatAmount(peak)}.`;
};

/** Smallest "nice" number (1, 2, 2.5, 5 x 10^n) at or above `value`, for the top of the y axis */
export const niceMax = (value: number): number => {
  if (!(value > 0)) {
    return 1;
  }
  const exponent = Math.floor(Math.log10(value));
  const base = Math.pow(10, exponent);
  const fraction = value / base;
  const step = [1, 2, 2.5, 5, 10].find(s => fraction <= s) ?? 10;
  return step * base;
};

/**
 * Smooth line through the points (cubic curves with horizontal tangents:
 * never overshoots, so a line never dips below a value it does not have).
 */
export const smoothPath = (points: readonly Pt[]): string => {
  if (points.length === 0) {
    return '';
  }
  const [first, ...rest] = points;
  let d = `M ${first.x} ${first.y}`;
  let prev = first;
  for (const p of rest) {
    const mid = (p.x - prev.x) / 2;
    d += ` C ${prev.x + mid} ${prev.y}, ${p.x - mid} ${p.y}, ${p.x} ${p.y}`;
    prev = p;
  }
  return d;
};

/** Closed shape under a line (for a soft fill) */
export const areaPath = (points: readonly Pt[], baseY: number): string => {
  if (points.length < 2) {
    return '';
  }
  const last = points[points.length - 1];
  return `${smoothPath(points)} L ${last.x} ${baseY} L ${points[0].x} ${baseY} Z`;
};

const TICK_COUNT = 3; // 0, 1/3... drawn as TICK_COUNT + 1 lines

/** Everything the chart view needs to draw (pure: easy to test) */
export const buildLineChart = (
  series: readonly RevenuePoint[],
  width: number,
  height: number,
  pad: ChartPadding,
  /** Scale the axis to one line only (the Income / Expense toggle). Default: both lines. */
  only?: 'income' | 'expense',
): LineChartGeometry => {
  const peak = series.reduce(
    (m, p) =>
      Math.max(
        m,
        only === 'expense' ? 0 : p.income,
        only === 'income' ? 0 : p.expense,
      ),
    0,
  );
  const max = niceMax(peak);

  const innerW = Math.max(0, width - pad.left - pad.right);
  const innerH = Math.max(0, height - pad.top - pad.bottom);
  const baseY = pad.top + innerH;

  const xAt = (i: number) =>
    series.length <= 1 ? pad.left + innerW / 2 : pad.left + (i * innerW) / (series.length - 1);
  const yAt = (v: number) => pad.top + (1 - v / max) * innerH;

  const incomePoints = series.map((p, i) => ({ x: xAt(i), y: yAt(p.income) }));
  const expensePoints = series.map((p, i) => ({ x: xAt(i), y: yAt(p.expense) }));

  return {
    max,
    baseY,
    ticks: Array.from({ length: TICK_COUNT + 1 }, (_, i) => {
      const value = max - (max / TICK_COUNT) * i;
      return { value, y: yAt(value) };
    }),
    labels: series.map((p, i) => ({ label: p.label, x: xAt(i) })),
    income: { points: incomePoints, path: smoothPath(incomePoints) },
    expense: { points: expensePoints, path: smoothPath(expensePoints) },
  };
};
