import { Tint } from '../../../shared/ui/tint';
import { FollowUp, FollowUpState } from './followUps.types';

export const STATE_TINT: Record<FollowUpState, Tint> = {
  pending: 'orange',
  completed: 'green',
  appointment: 'purple',
};

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const isOverdueFollowUp = (f: FollowUp, now = new Date()) =>
  f.state === 'pending' && !!f.date && new Date(f.date) < now && !isSameDay(new Date(f.date), now);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "04-Dec-2026, 5:45 PM" (same text on iOS and Android, no Intl needed) */
export const formatFullDate = (iso: string) => {
  const d = new Date(iso);
  const h = d.getHours();
  const time = `${h % 12 === 0 ? 12 : h % 12}:${`${d.getMinutes()}`.padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
  return `${`${d.getDate()}`.padStart(2, '0')}-${MONTHS[d.getMonth()]}-${d.getFullYear()}, ${time}`;
};
