import { useSyncExternalStore } from 'react';

import { Tint } from '../../../shared/ui/tint';

export type FollowUpType = 'call' | 'visit' | 'whatsapp';
export type FollowUpState = 'pending' | 'completed' | 'appointment';

export interface FollowUp {
  id: string;
  leadId: string;
  name: string;
  phone: string;
  source: string;
  serviceCategory: string;
  telecaller: string;
  type: FollowUpType;
  state: FollowUpState;
  /** How many follow-ups were already done for this lead */
  count: number;
  /** ISO date-time of the next / planned follow-up (none when never scheduled) */
  date?: string;
}

export const FOLLOW_UP_TYPE_LABELS: Record<FollowUpType, string> = {
  call: 'Call',
  visit: 'Visit',
  whatsapp: 'WhatsApp',
};

const at = (days: number, hour: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

/**
 * MOCK DATA until the follow-ups endpoint exists: replace `items` with an API load
 * and `markCompleted` with a PUT.
 */
let items: FollowUp[] = [
  { id: 'F1', leadId: 'LD-00058', name: 'Mohan', phone: '9854564558', source: 'Facebook', serviceCategory: 'Hair', telecaller: 'Sakthi', type: 'call', state: 'pending', count: 2, date: at(0, 16) },
  { id: 'F2', leadId: 'LD-00055', name: 'Unknown person', phone: '8667788636', source: 'Instagram', serviceCategory: 'Hair', telecaller: 'Sakthi', type: 'whatsapp', state: 'pending', count: 1, date: at(0, 11) },
  { id: 'F3', leadId: 'LD-00053', name: 'Kaveri', phone: '7094120283', source: 'Instagram', serviceCategory: 'Skin', telecaller: 'Priya', type: 'call', state: 'pending', count: 3, date: at(-1, 15) },
  { id: 'F4', leadId: 'LD-00054', name: 'Arun Prakash', phone: '7010181279', source: 'Instagram', serviceCategory: 'Laser', telecaller: 'Priya', type: 'visit', state: 'pending', count: 0, date: at(2, 10) },
  { id: 'F5', leadId: 'LD-00052', name: 'Selvi M', phone: '7305877188', source: 'Google', serviceCategory: 'Hair', telecaller: 'Meena', type: 'call', state: 'completed', count: 4, date: at(-2, 12) },
  { id: 'F6', leadId: 'LD-00051', name: 'Rajesh K', phone: '9600112233', source: 'Referral', serviceCategory: 'Weight loss', telecaller: 'Meena', type: 'visit', state: 'appointment', count: 2, date: at(1, 17) },
];

const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const useFollowUps = () => useSyncExternalStore(subscribe, () => items);

export const markCompleted = (id: string) => {
  items = items.map(f => (f.id === id ? { ...f, state: 'completed', count: f.count + 1 } : f));
  listeners.forEach(l => l());
};

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const isDueToday = (f: FollowUp, now = new Date()) =>
  f.state === 'pending' && !!f.date && sameDay(new Date(f.date), now);

export const isOverdueFollowUp = (f: FollowUp, now = new Date()) =>
  f.state === 'pending' && !!f.date && new Date(f.date) < now && !sameDay(new Date(f.date), now);

export const STATE_TINT: Record<FollowUpState, Tint> = {
  pending: 'orange',
  completed: 'green',
  appointment: 'purple',
};
