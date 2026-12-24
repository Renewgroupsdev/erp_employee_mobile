import { accessAllows, normalizeAccess, permissionGranted } from '../src/core/access/accessStore';
import { serverModules } from '../src/features/modules/model/modules';

describe('normalizeAccess (what the server sends at login)', () => {
  it('returns null when the server sent nothing', () => {
    expect(normalizeAccess({ token: 'x', user: {} })).toBeNull();
    expect(normalizeAccess(null)).toBeNull();
  });

  it('reads permissions as strings or objects, no duplicates', () => {
    const a = normalizeAccess({ permissions: ['leads.list', { key: 'leads.view' }, { name: 'leads.list' }, 5] });
    expect(a?.permissions).toEqual(['leads.list', 'leads.view']);
  });

  it('reads menu, snake_case quick actions and dashboard widgets', () => {
    const a = normalizeAccess({
      menu: [{ key: 'crm', label: 'CRM', icon: 'target', children: [{ label: 'Leads', route: 'Leads' }] }, { icon: 'x' }],
      dashboard: { widgets: [{ type: 'KPI_STRIP', settings: { title: 'Numbers' } }, { nope: 1 }] },
      quick_actions: [{ key: 'q1', label: 'Leads', route: 'Leads' }],
    });
    expect(a?.menu).toHaveLength(1);
    expect(a?.menu[0].children?.[0].key).toBe('Leads');
    expect(a?.widgets).toHaveLength(1);
    expect(a?.quickActions[0].route).toBe('Leads');
  });
});

describe('permissions', () => {
  it('matches exact, prefix wildcard and "*"', () => {
    expect(permissionGranted(['leads.list'], 'leads.list')).toBe(true);
    expect(permissionGranted(['leads.list'], 'leads.delete')).toBe(false);
    expect(permissionGranted(['hr.*'], 'hr.leave.approve')).toBe(true);
    expect(permissionGranted(['hr.*'], 'hrx.leave')).toBe(false);
    expect(permissionGranted(['*'], 'anything.at.all')).toBe(true);
  });

  it('allows everything only when the server sent no permission list', () => {
    expect(accessAllows(null, 'leads.list')).toBe(true);
    expect(accessAllows({ nav: [], permissions: [], menu: [], widgets: [], quickActions: [] }, 'leads.list')).toBe(true);
    expect(accessAllows({ nav: [], permissions: ["a.b"], menu: [], widgets: [], quickActions: [] }, 'leads.list')).toBe(false);
  });
});

describe('server menu', () => {
  const access = normalizeAccess({
    permissions: ['leads.list'],
    menu: [
      { key: 'leads', label: 'Leads', route: 'Leads', permission: 'leads.list' },
      { key: 'secret', label: 'Secret', permission: 'secret.view' },
      { key: 'reports', label: 'Reports', route: 'NotAScreen', endpoint: '{role_id}/reports' },
    ],
  });

  it('drops items the user has no permission for', () => {
    expect(serverModules(access)?.map(m => m.key)).toEqual(['leads', 'reports']);
  });

  it('opens a known screen directly, anything else through the generic module screen', () => {
    const [leads, reports] = serverModules(access) as NonNullable<ReturnType<typeof serverModules>>;
    expect(leads.route).toBe('Leads');
    expect(reports.route).toBeUndefined();
    expect(reports.endpoint).toBe('{role_id}/reports');
  });

  it('returns null (use the built-in menu) when the server sent no menu', () => {
    expect(serverModules(null)).toBeNull();
  });
});

describe('server nav tabs', () => {
  it('reads string tabs and object tabs', () => {
    const a = normalizeAccess({ nav: { tabs: ['home', { key: 'profile', label: 'Me' }] } });
    expect(a?.nav.map(t => t.key)).toEqual(['home', 'profile']);
    expect(a?.nav[1].label).toBe('Me');
  });
});
