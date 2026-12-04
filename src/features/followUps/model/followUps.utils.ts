import { Tint } from '../../../shared/ui/tint';
import { FollowUp, FollowUpFilters, FollowUpState, FollowUpStats } from './followUps.types';

export const STATE_TINT: Record<FollowUpState, Tint> = {
  pending: 'orange',
  completed: 'green',
  appointment: 'purple',
};

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const isDueToday = (f: FollowUp, now = new Date()) =>
  f.state === 'pending' && !!f.date && isSameDay(new Date(f.date), now);

export const isOverdueFollowUp = (f: FollowUp, now = new Date()) =>
  f.state === 'pending' && !!f.date && new Date(f.date) < now && !isSameDay(new Date(f.date), now);

export const computeFollowUpStats = (list: readonly FollowUp[], now = new Date()): FollowUpStats => ({
  totalLeads: new Set(list.map(f => f.leadId)).size,
  total: list.length,
  dueToday: list.filter(f => isDueToday(f, now)).length,
  completed: list.filter(f => f.state === 'completed').length,
  appointments: list.filter(f => f.state === 'appointment').length,
});

const DAY = 86400000;

/** Search + filters. The date filter looks at the follow-up date (today, next 7 / 30 days). */
export const applyFollowUpFilters = (
  list: readonly FollowUp[],
  f: FollowUpFilters,
  now = new Date(),
): FollowUp[] => {
  const q = f.query.trim().toLowerCase();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const until =
    f.date === 'today'
      ? startOfToday + DAY
      : f.date === 'week'
        ? startOfToday + 7 * DAY
        : f.date === 'month'
          ? startOfToday + 30 * DAY
          : 0;

  return list.filter(item => {
    if (until) {
      const t = item.date ? new Date(item.date).getTime() : NaN;
      // Today = this day only; week / month = from today to the end of the window
      if (Number.isNaN(t) || t < startOfToday || t >= until) {
        return false;
      }
    }
    return (
      (!q ||
        item.name.toLowerCase().includes(q) ||
        item.phone.includes(q) ||
        item.leadId.toLowerCase().includes(q)) &&
      (!f.state || item.state === f.state) &&
      (!f.type || item.type === f.type) &&
      (!f.source || item.source === f.source) &&
      (!f.branch || item.branch === f.branch) &&
      (!f.telecaller || item.telecaller === f.telecaller)
    );
  });
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "04-Dec-2026, 5:45 PM" (same text on iOS and Android, no Intl needed) */
export const formatFullDate = (iso: string) => {
  const d = new Date(iso);
  const h = d.getHours();
  const time = `${h % 12 === 0 ? 12 : h % 12}:${`${d.getMinutes()}`.padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
  return `${`${d.getDate()}`.padStart(2, '0')}-${MONTHS[d.getMonth()]}-${d.getFullYear()}, ${time}`;
};
