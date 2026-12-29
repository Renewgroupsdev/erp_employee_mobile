jest.mock('../src/features/approvals/service/approvalsService', () => ({ ApprovalsService: { list: jest.fn() } }));
jest.mock('../src/features/followUps/service/followUpsService', () => ({ FollowUpsService: { list: jest.fn() } }));
jest.mock('../src/features/leads/service/leadsService', () => ({ LeadsService: { stats: jest.fn() } }));
jest.mock('../src/features/appointments/service/appointmentsService', () => ({ AppointmentsService: { list: jest.fn() } }));

import { AccessData, setAccess } from '../src/core/access/accessStore';
import { AppointmentsService } from '../src/features/appointments/service/appointmentsService';
import { ApprovalsService } from '../src/features/approvals/service/approvalsService';
import { BriefData, buildBrief, dayKey, namesText, targetParams } from '../src/features/dailyBrief/model/dailyBrief';
import { loadBrief, loadCounts } from '../src/features/dailyBrief/service/dailyBriefService';
import { FollowUpsService } from '../src/features/followUps/service/followUpsService';
import { LeadsService } from '../src/features/leads/service/leadsService';

const approvals = ApprovalsService.list as jest.Mock;
const followUps = FollowUpsService.list as jest.Mock;
const leads = LeadsService.stats as jest.Mock;
const appointments = AppointmentsService.list as jest.Mock;

const allow = (...permissions: string[]) =>
  setAccess({ nav: [], menu: [], widgets: [], quickActions: [], permissions } as unknown as AccessData);
const NOTHING: BriefData = { approvals: null, followUps: null, overdue: null, appointments: null, notifications: 0, needsCheckIn: false };

beforeEach(() => {
  approvals.mockReset().mockResolvedValue({ items: [{ status: 'pending', requestedBy: 'Asha' }, { status: 'rejected', requestedBy: 'Ravi' }] });
  followUps.mockReset().mockResolvedValue({ items: [{ name: 'Meena' }, { name: 'Kumar' }], pagination: { total: 6 } });
  leads.mockReset().mockResolvedValue({ overdue: 3 });
  appointments.mockReset().mockResolvedValue({
    items: [
      { name: 'Divya', date: dayKey(), status: 'scheduled' },
      { name: 'Old', date: '2020-01-01', status: 'scheduled' },
      { name: 'Off', date: dayKey(), status: 'cancelled' },
    ],
  });
});

test('names: two of them, then how many more, each name once', () => {
  expect(namesText({ count: 6, names: ['Meena', 'Kumar', 'Asha'] })).toBe('Meena, Kumar +4');
  expect(namesText({ count: 1, names: ['Meena'] })).toBe('Meena');
  expect(namesText({ count: 2, names: ['Asha', 'Asha'] })).toBe('Asha +1');
  expect(namesText({ count: 3, names: ['', ' '] })).toBe('');
});

test('nothing to do: no rows, so no popup', () => {
  expect(buildBrief(NOTHING)).toEqual([]);
  expect(buildBrief({ ...NOTHING, approvals: { count: 0, names: [] } })).toEqual([]);
});

test('rows: approvals first, a reminder has no number', () => {
  const rows = buildBrief({ ...NOTHING, notifications: 2, needsCheckIn: true, followUps: { count: 6, names: ['Meena'] }, approvals: { count: 1, names: [] } });
  expect(rows.map(r => [r.key, r.count])).toEqual([['approvals', 1], ['followUps', 6], ['checkIn', undefined], ['notifications', 2]]);
  expect(rows[0].text).toBe('Tap to approve or reject');
});

test('load: counts only what is open today', async () => {
  allow('*');
  const d = await loadCounts({ unreadNotifications: 4, myDay: { marked: false, checkedOut: false, checkIn: null, checkOut: null } });
  expect(d).toEqual({
    approvals: { count: 1, names: ['Asha'] },
    followUps: { count: 6, names: ['Meena', 'Kumar'] },
    overdue: { count: 3, names: [] },
    appointments: { count: 1, names: ['Divya'] },
    notifications: 4,
    needsCheckIn: true,
  });
});

test('load: no permission = the API is not called', async () => {
  allow('followups.list');
  const d = await loadCounts(null);
  expect(d).toEqual({ ...NOTHING, followUps: { count: 6, names: ['Meena', 'Kumar'] } });
  expect(approvals).not.toHaveBeenCalled();
  expect(leads).not.toHaveBeenCalled();
  expect(appointments).not.toHaveBeenCalled();
});

test('load: one API fails, the others still show', async () => {
  allow('*');
  approvals.mockRejectedValue(new Error('500'));
  const d = await loadCounts(null);
  expect(d.approvals).toBeNull();
  expect(d.followUps?.count).toBe(6);
});

describe('popup sent by the server', () => {
  const item = { key: 'bills', title: 'Bills to check', text: 'Madurai', count: '2', tint: 'purple', icon: 'receipt', route: 'Approvals', filter: 'bill' };

  test('is used exactly, and the app does not count by itself', async () => {
    allow('*');
    const b = await loadBrief({ popup: { status: true, title: 'Hello', subtitle: null, button: 'Close', items: [item] } });
    expect(b).toEqual({
      title: 'Hello', subtitle: undefined, button: 'Close', message: undefined, locked: false, once: false,
      items: [{ key: 'bills-0', title: 'Bills to check', text: 'Madurai', count: 2, tint: 'purple', icon: 'receipt', target: { route: 'Approvals', filter: 'bill' } }],
    });
    expect(targetParams(b!.items[0].target!)).toEqual({ type: 'bill' });
    expect(approvals).not.toHaveBeenCalled();
  });

  test('show false or no rows: no popup', async () => {
    allow('*');
    expect(await loadBrief({ popup: { status: false, items: [item] } })).toBeNull();
    expect(await loadBrief({ popup: { show: false, items: [item] } })).toBeNull();
    expect(await loadBrief({ popup: { show: true, items: [] } })).toBeNull();
    expect(await loadBrief({ popup: { show: true, items: null } })).toBeNull();
    expect(approvals).not.toHaveBeenCalled();
  });

  test('a task with a time limit', async () => {
    const b = await loadBrief({ popup: { status: true, message: 'Otherwise your ID will be suspended.', canClose: false, repeat: 'once', items: [{ title: 'KYC', route: 'Onboarding', deadline: '2026-12-31T12:30:00Z' }] } });
    expect(b).toMatchObject({ message: 'Otherwise your ID will be suspended.', locked: true, once: true });
    expect(b!.items[0]).toMatchObject({ deadline: '2026-12-31T12:30:00Z', target: { route: 'Onboarding' } });
  });

  test('unknown values do not break it', async () => {
    const b = await loadBrief({ popup: { items: [{ title: 'Holiday tomorrow', tint: 'red', route: 'Nope', count: null }, { title: '' }] } });
    expect(b!.items).toEqual([{ key: '-0', title: 'Holiday tomorrow', text: '', count: undefined, tint: 'primary', icon: '', target: undefined }]);
    expect(targetParams({ route: 'FollowUps', filter: 'nope' })).toBeUndefined();
  });

  test('not sent: the app counts by itself', async () => {
    allow('*');
    const b = await loadBrief({});
    expect(b!.items.map(i => i.key)).toEqual(['approvals', 'followUps', 'overdue', 'appointments']);
  });
});
