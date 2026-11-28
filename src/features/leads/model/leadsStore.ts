import { useSyncExternalStore } from 'react';

import { Lead, LeadStats } from './leads.types';

/**
 * Leads store (in memory). MOCK DATA until the leads endpoint exists:
 * replace `seed` with an API load, and `addLead` with a POST.
 */
const daysFromNow = (days: number, hour = 11) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

const seed: Lead[] = [
  {
    id: 'L-1058',
    name: 'Anitha Rajan',
    phone: '9840012345',
    source: 'Instagram',
    gender: 'female',
    serviceCategory: 'Hair',
    status: 'new',
    belongsTo: 'branch',
    branch: 'Renew Madurai',
    telecaller: 'Priya',
    createdAt: daysFromNow(0, 9),
    contacted: false,
  },
  {
    id: 'L-1057',
    name: 'Karthik S',
    phone: '9944455566',
    source: 'Facebook',
    gender: 'male',
    serviceCategory: 'Skin',
    status: 'followUp',
    belongsTo: 'branch',
    branch: 'Renew Madurai',
    telecaller: 'Arun',
    createdAt: daysFromNow(-2),
    nextFollowUp: daysFromNow(0, 16),
    contacted: true,
  },
  {
    id: 'L-1056',
    name: 'Divya Menon',
    phone: '9876501234',
    source: 'Google',
    gender: 'female',
    serviceCategory: 'Laser',
    status: 'followUp',
    belongsTo: 'branch',
    branch: 'Renew Chennai',
    telecaller: 'Meena',
    createdAt: daysFromNow(-5),
    nextFollowUp: daysFromNow(-1),
    contacted: true,
  },
  {
    id: 'L-1055',
    name: 'Mohammed Imran',
    phone: '9790098765',
    source: 'Walk-in',
    gender: 'male',
    serviceCategory: 'Hair',
    status: 'converted',
    belongsTo: 'branch',
    branch: 'Renew Madurai',
    telecaller: 'Priya',
    createdAt: daysFromNow(-9),
    contacted: true,
  },
  {
    id: 'L-1054',
    name: 'Lakshmi Narayanan',
    phone: '9600123987',
    source: 'Referral',
    gender: 'female',
    serviceCategory: 'Weight loss',
    status: 'contacted',
    belongsTo: 'franchise',
    branch: 'Renew Bengaluru',
    telecaller: 'Arun',
    createdAt: daysFromNow(-3),
    contacted: true,
  },
  {
    id: 'L-1053',
    name: 'Suresh Kumar',
    phone: '9500776655',
    source: 'Instagram',
    gender: 'male',
    serviceCategory: 'Skin',
    status: 'new',
    belongsTo: 'branch',
    branch: 'Renew Madurai',
    telecaller: 'Unassigned',
    createdAt: daysFromNow(-1),
    contacted: false,
  },
  {
    id: 'L-1052',
    name: 'Revathi P',
    phone: '9087654321',
    source: 'Facebook',
    gender: 'female',
    serviceCategory: 'Hair',
    status: 'lost',
    belongsTo: 'branch',
    branch: 'Renew Chennai',
    telecaller: 'Meena',
    createdAt: daysFromNow(-14),
    contacted: true,
  },
];

let leads: Lead[] = seed;
let nextNumber = 1059;
const listeners = new Set<() => void>();

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const useLeads = () => useSyncExternalStore(subscribe, () => leads);

/** Adds a lead at the top of the list and returns it */
export const addLead = (input: Omit<Lead, 'id' | 'createdAt' | 'contacted'>): Lead => {
  const lead: Lead = {
    ...input,
    id: `L-${nextNumber++}`,
    createdAt: new Date().toISOString(),
    contacted: input.status !== 'new',
  };
  leads = [lead, ...leads];
  listeners.forEach(l => l());
  return lead;
};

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
