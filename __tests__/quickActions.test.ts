import { AccessData } from '../src/core/access/accessStore';
import { mainDashboard } from '../src/features/dashboard/configs/mainDashboard';
import { getDashboardQuickActions } from '../src/features/dashboard/registry/dashboardRegistry';
import { resolveQuickActions } from '../src/features/dashboard/registry/serverWidgets';

const access = (over: Partial<AccessData> = {}): AccessData => ({ nav: [], permissions: ['leads.create'], menu: [], widgets: [], quickActions: [], ...over });
const builtIn = getDashboardQuickActions(mainDashboard.id, 99);
const keys = (sent: unknown, a: AccessData | null) => resolveQuickActions(sent, a, builtIn).map(x => x.key);
const lead = { key: 'addLead', label: 'Add lead', icon: 'plus', tint: 'blue', route: 'AddLead', permission: 'leads.create' };

it('shows the list of the dashboard API, in its order, with its texts', () => {
  const list = resolveQuickActions([lead, { key: 'att', label: 'Attendance', tab: 'attendance' }], access(), builtIn);
  expect(list).toEqual([
    { key: 'addLead', label: 'Add lead', icon: 'plus', tint: 'blue', target: { type: 'route', route: 'AddLead' } },
    { key: 'att', label: 'Attendance', icon: 'grid', tint: 'primary', target: { type: 'tab', tab: 'attendance' } },
  ]);
});

it('the dashboard API wins over the login answer; an empty list shows nothing', () => {
  const a = access({ quickActions: [{ key: 'old', label: 'Old' }] });
  expect(keys([lead], a)).toEqual(['addLead']);
  expect(keys([], a)).toEqual([]);
  expect(keys(undefined, a)).toEqual(['old']);
});

it('leaves out actions without permission and broken rows', () => {
  expect(keys([lead, { key: 'hr', label: 'HR', permission: 'hr.employees.list' }, { icon: 'x' }, null], access())).toEqual(['addLead']);
});

it('uses the built-in list only when the server sent none', () => {
  expect(keys(undefined, null)).toEqual(builtIn.map(x => x.key));
  expect(keys(undefined, access())).toEqual(builtIn.map(x => x.key));
});
