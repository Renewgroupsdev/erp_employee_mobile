import { Tint } from '../../../shared/ui/tint';
import { Lead, LeadStatus } from './leads.types';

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


const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const isOverdue = (lead: Lead, now = new Date()) =>
  lead.status === 'followUp' &&
  !!lead.nextFollowUp &&
  new Date(lead.nextFollowUp) < now &&
  !isSameDay(new Date(lead.nextFollowUp), now);
