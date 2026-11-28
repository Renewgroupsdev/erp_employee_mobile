import { resolveRole } from '../src/core/auth/roles';
import { PermissionService, resolvePermissions } from '../src/core/permissions';
import { resolveNavConfig } from '../src/navigation/dynamic/resolveNavConfig';

const BM = { role_name: 'Branch Manager' };

const tabKeys = (config: ReturnType<typeof resolveNavConfig>) => config.tabs.map(t => t.key);

describe('role resolution', () => {
  it('matches Branch Manager however the server spells it', () => {
    expect(resolveRole({ role_name: 'Branch Manager' }).known).toBe('branchmanager');
    expect(resolveRole({ role_name: 'branch_manager' }).known).toBe('branchmanager');
    expect(resolveRole({ role_name: 'BRANCH-MANAGER' }).known).toBe('branchmanager');
    expect(resolveRole({ role: 'Branch Manager' }).known).toBe('branchmanager');
  });

  it('never resolves an unknown or missing role', () => {
    expect(resolveRole({ role_name: 'Receptionist' }).known).toBeNull();
    expect(resolveRole({ role_name: 'Receptionist' }).raw).toBe('Receptionist');
    expect(resolveRole(null).known).toBeNull();
    expect(resolveRole({}).known).toBeNull();
  });

  it('ignores employee code (role comes only from the role fields)', () => {
    const user = { emp_code: 'BM-001', role_name: 'Receptionist' } as never;
    expect(resolveRole(user).known).toBeNull();
  });
});

describe('roles list from the login response', () => {
  it('reads a role from a roles array of objects', () => {
    expect(resolveRole({ roles: [{ id: 3, role_name: 'Telecaller' }] }).known).toBe('telecaller');
    expect(resolveRole({ roles: [{ role_id: 3, name: 'Tele Caller' }] }).known).toBe('telecaller');
    expect(resolveRole({ roles: ['Telecaller'] }).known).toBe('telecaller');
  });

  it('picks the first supported role in the list', () => {
    const user = { roles: [{ role_name: 'Receptionist' }, { role_name: 'Telecaller' }] };
    expect(resolveRole(user).known).toBe('telecaller');
  });

  it('a roles list with no supported role is unknown', () => {
    expect(resolveRole({ roles: [{ role_name: 'Receptionist' }] }).known).toBeNull();
    expect(resolveRole({ roles: [] }).known).toBeNull();
  });
});

describe('telecaller', () => {
  const TC = { role_name: 'Telecaller' };

  it('gets its own tabs and dashboard, not Branch Manager navigation', () => {
    const config = resolveNavConfig(TC);
    expect(tabKeys(config)).toEqual(['home', 'attendance', 'profile']);
    expect(config.dashboard).toBe('telecaller');
  });

  it('has no approval permissions', () => {
    const granted = resolvePermissions(TC);
    expect(granted.has('dashboard.view')).toBe(true);
    expect(granted.has('approvals.view')).toBe(false);
  });

  it('is resolved from a roles list too', () => {
    const config = resolveNavConfig({ roles: [{ id: 5, role_name: 'Telecaller' }] });
    expect(config.dashboard).toBe('telecaller');
  });
});

describe('permissions', () => {
  afterEach(() => PermissionService.clear());

  it('gives Branch Manager the provisional role permissions', () => {
    const granted = resolvePermissions(BM);
    expect(granted.has('dashboard.view')).toBe(true);
    expect(granted.has('approvals.review')).toBe(true);
  });

  it('gives an unknown role nothing', () => {
    expect(resolvePermissions({ role_name: 'Receptionist' }).size).toBe(0);
    expect(resolvePermissions(null).size).toBe(0);
  });

  it('backend permissions replace the role table and unknown keys are ignored', () => {
    PermissionService.setBackendPermissions(['profile.view', 'made.up']);
    const granted = resolvePermissions(BM);
    expect([...granted]).toEqual(['profile.view']);
  });
});

describe('resolveNavConfig', () => {
  it('Branch Manager gets the branch manager tabs and dashboard', () => {
    const config = resolveNavConfig(BM);
    expect(tabKeys(config)).toEqual(['home', 'attendance', 'profile']);
    expect(config.dashboard).toBe('branchManager');
    expect(config.initialTab).toBe('home');
  });

  it('an unknown role gets only the restricted tab (never Branch Manager navigation)', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const config = resolveNavConfig({ role_name: 'Receptionist' });
    expect(tabKeys(config)).toEqual(['restricted']);
    expect(config.dashboard).toBe('restricted');
    warn.mockRestore();
  });

  it('no user or no role gets the restricted tab', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(tabKeys(resolveNavConfig(null))).toEqual(['restricted']);
    expect(tabKeys(resolveNavConfig({}))).toEqual(['restricted']);
    warn.mockRestore();
  });

  it('a server config cannot give an unknown role any tab', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const server = {
      dashboard: 'branchManager',
      tabs: [{ key: 'home', screen: 'home', label: 'Home', icon: 'home' }],
    };
    expect(tabKeys(resolveNavConfig({ role_name: 'Receptionist' }, server))).toEqual(['restricted']);
    warn.mockRestore();
  });

  it('a server config may narrow and reorder the tabs of a known role', () => {
    const server = {
      initialTab: 'attendance',
      tabs: [
        { key: 'attendance', screen: 'attendance', label: 'Attendance', icon: 'attendance' },
        { key: 'home', screen: 'home', label: 'Home', icon: 'home' },
      ],
    };
    const config = resolveNavConfig(BM, server);
    expect(tabKeys(config)).toEqual(['attendance', 'home']);
    expect(config.initialTab).toBe('attendance');
    expect(config.dashboard).toBe('branchManager'); // the role decides the dashboard
  });

  it('server tabs for unknown screens or the restricted screen are dropped', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const server = {
      tabs: [
        { key: 'x', screen: 'doesNotExist', label: 'X', icon: 'grid' },
        { key: 'restricted', screen: 'restricted', label: 'R', icon: 'user' },
      ],
    };
    // nothing usable from the server -> the role's own tabs
    expect(tabKeys(resolveNavConfig(BM, server))).toEqual(['home', 'attendance', 'profile']);
    warn.mockRestore();
  });

  it('a tab is removed when the user lacks its permission', () => {
    PermissionService.setBackendPermissions(['dashboard.view', 'profile.view']);
    expect(tabKeys(resolveNavConfig(BM))).toEqual(['home', 'profile']);
    PermissionService.clear();
  });

  it('no allowed tab left falls back to restricted', () => {
    PermissionService.setBackendPermissions(['approvals.view']);
    expect(tabKeys(resolveNavConfig(BM))).toEqual(['restricted']);
    PermissionService.clear();
  });
});
