import { TelecallerStats } from './telecaller.types';

/**
 * SAMPLE DATA so the dashboard design can be seen.
 * Not real numbers. Replaced by the API response once the telecaller endpoint is
 * confirmed (see service/telecallerService.ts).
 */
export const MOCK_TELECALLER_STATS: TelecallerStats = {
  callStatus: 'online',
  calls: { today: 18, target: 30 },
  followUps: { dueToday: 9, overdue: 3 },
  appointments: { today: 4, upcoming: 11 },
  conversion: { percent: 24, converted: 6, leads: 25 },
  assignedLeads: { total: 48, new: 7 },
  work: {
    taskCompletion: { done: 7, total: 10 },
    daysPresent: { present: 18, workingDays: 22 },
    leaveLeft: 6,
    lastPayslip: { amount: 18650, month: '2026-10-01' },
  },
  tasks: [
    { id: 't1', name: 'Call back Anitha M about PRP offer', date: '2026-11-27' },
    { id: 't2', name: 'Update lead sheet for Madurai camp', date: '2026-11-26' },
    { id: 't3', name: 'Confirm Saturday appointments', date: '2026-11-25' },
  ],
};
