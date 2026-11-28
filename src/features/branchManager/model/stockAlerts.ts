import { StockAlerts, StockExpiringItem, StockLowItem } from './branchManager.types';
import { formatCurrency } from './branchManager.utils';

export type StockTone = 'red' | 'orange' | 'blue';

export interface LowStockRow {
  id: string;
  name: string;
  location: string;
  quantity: number;
  min: number;
  /** Filled blocks of the 10-block level bar */
  filled: number;
  statusLabel: string;
  tone: StockTone;
}

export interface ExpiringRow {
  id: string;
  name: string;
  /** "Bengaluru • B-2026-0001-01 • 3 units" */
  details: string;
  /** "NOV" */
  month: string;
  /** "25" */
  day: string;
  pillLabel: string;
  tone: StockTone;
}

export interface StockAlertsView {
  /** The value card; null when no value was sent */
  hero: { value: string; caption: string } | null;
  /** The Low stock / Expiring tiles; only for the lists that were sent */
  tiles: { key: 'low' | 'expiring'; count: number; label: string; caption: string }[];
  /** Empty = the "Running low" group is hidden */
  lowItems: LowStockRow[];
  /** Empty = the "Expiring soon" group is hidden */
  expiringItems: ExpiringRow[];
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const BLOCKS = 10;

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const lowRow = (item: StockLowItem): LowStockRow => {
  const ratio = item.min > 0 ? item.quantity / item.min : 0;
  const out = item.quantity <= 0;
  const critical = !out && ratio <= 0.5;
  return {
    id: item.id,
    name: item.name,
    location: item.location ?? '',
    quantity: item.quantity,
    min: item.min,
    filled: out ? 0 : Math.min(BLOCKS, Math.max(1, Math.round(ratio * BLOCKS))),
    statusLabel: out ? 'Out of stock' : critical ? 'Critical' : 'Low',
    tone: out ? 'red' : critical ? 'orange' : 'blue',
  };
};

/** Whole days from `today` to an ISO date (negative = already past). Timezone-safe. */
export const daysUntil = (iso: string, today: Date = new Date()): number => {
  const [y, m, d] = iso.split('-').map(Number);
  const target = Date.UTC(y, m - 1, d);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((target - now) / 86400000);
};

const expiringRow = (item: StockExpiringItem, today: Date): ExpiringRow => {
  const days = daysUntil(item.expiryDate, today);
  const [, m, d] = item.expiryDate.split('-').map(Number);

  let pillLabel: string;
  let tone: StockTone;
  if (days < 0) {
    pillLabel = `Expired ${plural(-days, 'day')} ago`;
    tone = 'red';
  } else if (days === 0) {
    pillLabel = 'Expires today';
    tone = 'red';
  } else {
    pillLabel = `Expires in ${plural(days, 'day')}`;
    tone = days <= 7 ? 'orange' : 'blue';
  }

  return {
    id: item.id,
    name: item.name,
    details: [item.location, item.batch, plural(item.units, 'unit')].filter(Boolean).join(' • '),
    month: MONTHS[(m - 1 + 12) % 12] ?? '',
    day: `${d}`,
    pillLabel,
    tone,
  };
};

/**
 * "Stock Alerts" section. Everything is optional and dynamic:
 *  - returns null (the whole section is hidden) when nothing at all was sent
 *  - the value card shows only when `value` was sent
 *  - a tile shows only for a list that was sent
 *  - "Running low" / "Expiring soon" groups show only when their list has items
 * Expiring rows are sorted soonest first; low-stock rows lowest ratio first.
 */
export const buildStockAlerts = (
  alerts?: StockAlerts,
  today: Date = new Date(),
): StockAlertsView | null => {
  if (!alerts) {
    return null;
  }

  const lowItems = (alerts.lowStock ?? [])
    .map(lowRow)
    .sort((a, b) => a.quantity / (a.min || 1) - b.quantity / (b.min || 1));
  const expiringItems = [...(alerts.expiring ?? [])]
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
    .map(item => expiringRow(item, today));

  const heroParts = [
    alerts.units !== undefined ? plural(alerts.units, 'unit') : null,
    alerts.products !== undefined ? plural(alerts.products, 'product') : null,
  ].filter(Boolean);

  const hero =
    alerts.value === undefined
      ? null
      : { value: formatCurrency(alerts.value), caption: heroParts.join(' • ') };

  const tiles: StockAlertsView['tiles'] = [];
  if (alerts.lowStock) {
    tiles.push({
      key: 'low',
      count: alerts.lowStock.length,
      label: 'Low stock',
      caption: alerts.lowThreshold !== undefined ? `below ${alerts.lowThreshold}` : 'needs restocking',
    });
  }
  if (alerts.expiring) {
    tiles.push({
      key: 'expiring',
      count: alerts.expiring.length,
      label: 'Expiring',
      caption:
        alerts.expiryWindowDays !== undefined ? `within ${alerts.expiryWindowDays} days` : 'batches',
    });
  }

  if (!hero && tiles.length === 0 && lowItems.length === 0 && expiringItems.length === 0) {
    return null;
  }
  return { hero, tiles, lowItems, expiringItems };
};
