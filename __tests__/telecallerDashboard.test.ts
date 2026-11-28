import { MOCK_TELECALLER_STATS } from '../src/features/telecaller/model/telecaller.mock';
import {
  buildTaskRows,
  buildTelecallerMetrics,
  buildWorkMetrics,
} from '../src/features/telecaller/model/telecaller.utils';

describe('telecaller My work and tasks', () => {
  const work = Object.fromEntries(buildWorkMetrics(MOCK_TELECALLER_STATS).map(m => [m.key, m]));

  it('shows the four My work cards in order', () => {
    expect(buildWorkMetrics(MOCK_TELECALLER_STATS).map(m => m.key)).toEqual([
      'taskCompletion',
      'daysPresent',
      'leaveLeft',
      'lastPayslip',
    ]);
  });

  it('shows counts and captions', () => {
    expect(work.taskCompletion).toMatchObject({ value: '7/10', caption: '70% done' });
    expect(work.daysPresent).toMatchObject({ value: '18', caption: 'of 22 working days' });
    expect(work.leaveLeft).toMatchObject({ value: '6', caption: 'days' });
    expect(work.lastPayslip).toMatchObject({ value: '₹18,650', caption: 'Oct 2026' });
  });

  it('handles no tasks and one leave day left', () => {
    const none = {
      ...MOCK_TELECALLER_STATS,
      work: {
        ...MOCK_TELECALLER_STATS.work,
        taskCompletion: { done: 0, total: 0 },
        leaveLeft: 1,
      },
    };
    const tiles = Object.fromEntries(buildWorkMetrics(none).map(m => [m.key, m]));
    expect(tiles.taskCompletion).toMatchObject({ value: '0/0', caption: '0% done' });
    expect(tiles.leaveLeft.caption).toBe('day');
  });

  it('lists only the first two tasks with name and readable date', () => {
    const rows = buildTaskRows(MOCK_TELECALLER_STATS.tasks, 2);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({
      id: 't1',
      name: 'Call back Anitha M about PRP offer',
      date: '27 Nov 2026',
    });
  });

  it('returns no rows for an empty task list', () => {
    expect(buildTaskRows([], 2)).toEqual([]);
  });
});

describe('telecaller dashboard numbers', () => {
  const metrics = buildTelecallerMetrics(MOCK_TELECALLER_STATS);
  const byKey = Object.fromEntries(metrics.map(m => [m.key, m]));

  it('has the five My day tiles in order', () => {
    expect(metrics.map(m => m.key)).toEqual([
      'callsToday',
      'followUps',
      'appointments',
      'conversion',
      'assignedLeads',
    ]);
  });

  it('shows counts and captions from the stats', () => {
    expect(byKey.callsToday).toMatchObject({ value: '18', caption: 'of 30 target' });
    expect(byKey.followUps).toMatchObject({ value: '9', caption: '3 overdue' });
    expect(byKey.appointments).toMatchObject({ value: '4', caption: '11 upcoming' });
    expect(byKey.conversion).toMatchObject({ value: '24%', caption: '6 of 25 leads' });
    expect(byKey.assignedLeads).toMatchObject({ value: '48', caption: '7 new' });
  });

  it('handles no overdue follow-ups and a single lead', () => {
    const quiet = {
      ...MOCK_TELECALLER_STATS,
      followUps: { dueToday: 0, overdue: 0 },
      conversion: { percent: 0, converted: 0, leads: 1 },
    };
    const tiles = Object.fromEntries(buildTelecallerMetrics(quiet).map(m => [m.key, m]));
    expect(tiles.followUps.caption).toBe('due today');
    expect(tiles.conversion.caption).toBe('0 of 1 lead');
  });

  it('sample data carries the call status shown in the header', () => {
    expect(['online', 'offline']).toContain(MOCK_TELECALLER_STATS.callStatus);
  });
});
