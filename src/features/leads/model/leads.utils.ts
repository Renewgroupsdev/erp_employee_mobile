import { Tint } from '../../../shared/ui/tint';
import { Lead, LeadFilters, LeadStats, LeadStatus } from './leads.types';

export const STATUS_TINT: Record<LeadStatus, Tint> = {
  new: 'blue',
  contacted: 'primary',
  followUp: 'orange',
  converted: 'green',
  lost: 'pink',
};

export const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() ?? '')
    .join('') || '?';

/** "Today, 4:00 PM" / "Tomorrow" / "Yesterday" / "12 Nov" */
export const formatLeadDate = (iso: string, now = new Date()) => {
  const d = new Date(iso);
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((start(d) - start(now)) / 86400000);
  const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  if (diffDays === 0) {
    return `Today, ${time}`;
  }
  if (diffDays === 1) {
    return 'Tomorrow';
  }
  if (diffDays === -1) {
    return 'Yesterday';
  }
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

/* ---------------- stats and filters (pure, so they work the same on mock and API data) ---------------- */


const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const isOverdue = (lead: Lead, now = new Date()) =>
  lead.status === 'followUp' &&
  !!lead.nextFollowUp &&
  new Date(lead.nextFollowUp) < now &&
  !isSameDay(new Date(lead.nextFollowUp), now);

export const computeStats = (list: readonly Lead[], now = new Date()): LeadStats => {
  const converted = list.filter(l => l.status === 'converted').length;
  return {
    total: list.length,
    followUpsToday: list.filter(
      l => l.status === 'followUp' && !!l.nextFollowUp && isSameDay(new Date(l.nextFollowUp), now),
    ).length,
    overdue: list.filter(l => isOverdue(l, now)).length,
    notContacted: list.filter(l => !l.contacted).length,
    conversionRate: list.length ? Math.round((converted / list.length) * 100) : 0,
  };
};

const DAY = 86400000;

export const applyFilters = (list: readonly Lead[], f: LeadFilters, now = new Date()): Lead[] => {
  const q = f.query.trim().toLowerCase();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const since =
    f.date === 'today' ? startOfToday : f.date === 'week' ? startOfToday - 6 * DAY : f.date === 'month' ? startOfToday - 29 * DAY : 0;

  return list.filter(
    l =>
      (!q || l.name.toLowerCase().includes(q) || l.phone.includes(q) || l.id.toLowerCase().includes(q)) &&
      (!f.source || l.source === f.source) &&
      (!f.branch || l.branch === f.branch) &&
      (!f.telecaller || l.telecaller === f.telecaller) &&
      (!since || new Date(l.createdAt).getTime() >= since),
  );
};

