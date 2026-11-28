import { KNOWN_ROLES, KnownRole } from '../src/core/auth/roles';
import { ROLE_PERMISSIONS } from '../src/core/permissions/rolePermissions';
import { DASHBOARD_CONFIGS, ROLE_DASHBOARDS } from '../src/features/dashboard/registry/dashboardRegistry';
import {
  ALL_QUICK_ACTIONS,
  pickQuickActions,
  QUICK_ACTION_CATALOG,
} from '../src/features/dashboard/registry/quickActions';
import { WidgetType } from '../src/features/dashboard/types/DashboardTypes';
import { ICON_REGISTRY } from '../src/navigation/dynamic/iconRegistry';
import { ROLE_NAV_CONFIGS } from '../src/navigation/dynamic/navConfigPresets';

const ROLES = Object.values(KNOWN_ROLES) as KnownRole[];

describe('dashboard configs are consistent with each role', () => {
  it.each(ROLES)('%s: the dashboard in the nav config exists and matches the registry', role => {
    const dashboardId = ROLE_NAV_CONFIGS[role].dashboard;
    expect(DASHBOARD_CONFIGS[dashboardId]).toBeDefined();
    expect(ROLE_DASHBOARDS[role]).toBe(dashboardId);
  });

  it.each(ROLES)('%s: widget keys are unique', role => {
    const keys = DASHBOARD_CONFIGS[ROLE_DASHBOARDS[role]].widgets.map(w => w.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it.each(ROLES)('%s: every widget needs only permissions the role has', role => {
    const granted = new Set<string>(ROLE_PERMISSIONS[role]);
    DASHBOARD_CONFIGS[ROLE_DASHBOARDS[role]].widgets.forEach(widget => {
      (widget.requires ?? []).forEach(p => expect(granted.has(p)).toBe(true));
    });
  });

  it.each(ROLES)('%s: quick actions open tabs the role has, with known icons', role => {
    const tabs = new Set(ROLE_NAV_CONFIGS[role].tabs.map(t => t.key));
    const granted = new Set<string>(ROLE_PERMISSIONS[role]);

    DASHBOARD_CONFIGS[ROLE_DASHBOARDS[role]].widgets.forEach(widget => {
      if (widget.type !== 'QUICK_ACTIONS') {
        return;
      }
      widget.settings.actions.forEach(action => {
        expect(ICON_REGISTRY[action.icon]).toBeDefined();
        (action.requires ?? []).forEach(p => expect(granted.has(p)).toBe(true));
        if (action.target.type === 'tab') {
          expect(tabs.has(action.target.tab)).toBe(true);
        }
      });
    });
  });
});

/** Labels of the quick actions a role would SEE (config filtered by the role's permissions) */
const visibleQuickActions = (role: KnownRole): string[] => {
  const granted = new Set<string>(ROLE_PERMISSIONS[role]);
  const widgets = DASHBOARD_CONFIGS[ROLE_DASHBOARDS[role]].widgets;
  const quick = widgets.find(w => w.type === 'QUICK_ACTIONS');
  if (quick?.type !== 'QUICK_ACTIONS') {
    return [];
  }
  return quick.settings.actions
    .filter(a => (a.requires ?? []).every(p => granted.has(p)))
    .map(a => a.label);
};

describe('shared quick action catalog', () => {
  const entries = Object.entries(QUICK_ACTION_CATALOG);

  it('has unique keys that match the catalog key', () => {
    entries.forEach(([key, action]) => expect(action.key).toBe(key));
    expect(new Set(entries.map(([, a]) => a.label)).size).toBe(entries.length);
  });

  it('every action names a permission, a known icon, and a real tab when it opens one', () => {
    const allTabs = new Set(ROLES.flatMap(r => ROLE_NAV_CONFIGS[r].tabs.map(t => t.key)));
    entries.forEach(([, action]) => {
      expect(action.requires.length).toBeGreaterThan(0);
      expect(ICON_REGISTRY[action.icon]).toBeDefined();
      if (action.target.type === 'tab') {
        expect(allTabs.has(action.target.tab)).toBe(true);
      }
    });
  });

  it('the Branch Manager config uses the whole catalog, and the role can see all of it', () => {
    const quick = DASHBOARD_CONFIGS.branchManager.widgets.find(w => w.type === 'QUICK_ACTIONS');
    expect(quick?.type === 'QUICK_ACTIONS' && quick.settings.actions).toBe(ALL_QUICK_ACTIONS);
    expect(ALL_QUICK_ACTIONS).toHaveLength(entries.length);

    const granted = new Set<string>(ROLE_PERMISSIONS[KNOWN_ROLES.BRANCH_MANAGER]);
    ALL_QUICK_ACTIONS.forEach(a => (a.requires ?? []).forEach(p => expect(granted.has(p)).toBe(true)));
  });

  it('the Telecaller config lists exactly its four actions, in order', () => {
    const quick = DASHBOARD_CONFIGS.telecaller.widgets.find(w => w.type === 'QUICK_ACTIONS');
    expect(quick?.type === 'QUICK_ACTIONS' && quick.settings.actions.map(a => a.key)).toEqual([
      'leads',
      'followUps',
      'appointments',
      'callCenter',
    ]);
  });

  it('even the whole catalog never shows Stock, Branch or Approvals to a telecaller', () => {
    const granted = new Set<string>(ROLE_PERMISSIONS[KNOWN_ROLES.TELECALLER]);
    const visible = ALL_QUICK_ACTIONS.filter(a => (a.requires ?? []).every(p => granted.has(p))).map(
      a => a.key,
    );
    expect(visible).not.toContain('stock');
    expect(visible).not.toContain('branch');
    expect(visible).not.toContain('approvals');
  });

  it('pickQuickActions returns the catalog entries in the order asked', () => {
    expect(pickQuickActions(['stock', 'leads']).map(a => a.key)).toEqual(['stock', 'leads']);
  });
});

describe('quick actions by role', () => {
  it('Branch Manager sees the six business shortcuts and the four screen shortcuts', () => {
    expect(visibleQuickActions(KNOWN_ROLES.BRANCH_MANAGER)).toEqual([
      'Leads',
      'Follow-ups',
      'Appointments',
      'Call center',
      'Stock',
      'Branch',
      'Approvals',
      'Attendance',
      'Notifications',
      'My profile',
    ]);
  });

  it('Telecaller sees only its call-work shortcuts: no Stock, no Branch, no Approvals', () => {
    expect(visibleQuickActions(KNOWN_ROLES.TELECALLER)).toEqual([
      'Leads',
      'Follow-ups',
      'Appointments',
      'Call center',
    ]);
  });

  it('every shortcut asks for a permission (none is open to everyone)', () => {
    ROLES.forEach(role => {
      const widgets = DASHBOARD_CONFIGS[ROLE_DASHBOARDS[role]].widgets;
      widgets.forEach(w => {
        if (w.type === 'QUICK_ACTIONS') {
          w.settings.actions.forEach(a => expect((a.requires ?? []).length).toBeGreaterThan(0));
        }
      });
    });
  });

  it('a role that loses a permission loses the shortcut (backend permissions replace the table)', () => {
    // Same filter the dashboard uses, with a backend list that has no stock / branch access
    const granted = new Set<string>(['dashboard.view', 'leads.view']);
    const quick = DASHBOARD_CONFIGS.branchManager.widgets.find(w => w.type === 'QUICK_ACTIONS');
    const labels =
      quick?.type === 'QUICK_ACTIONS'
        ? quick.settings.actions
            .filter(a => (a.requires ?? []).every(p => granted.has(p)))
            .map(a => a.label)
        : [];
    expect(labels).toEqual(['Leads']);
  });
});

describe('Branch Manager quick actions (same widget as the telecaller)', () => {
  const widgets = DASHBOARD_CONFIGS.branchManager.widgets;

  it('the shortcuts that already have a screen open it; the new business ones say "coming soon"', () => {
    const quick = widgets.find(w => w.type === 'QUICK_ACTIONS');
    if (quick?.type !== 'QUICK_ACTIONS') {
      throw new Error('missing quick actions');
    }
    const byLabel = Object.fromEntries(quick.settings.actions.map(a => [a.label, a.target.type]));
    expect(byLabel).toMatchObject({
      Approvals: 'route',
      Attendance: 'tab',
      Notifications: 'route',
      'My profile': 'tab',
      Leads: 'soon',
      Stock: 'soon',
      Branch: 'soon',
    });
  });

  it('sits after the KPI cards and before the revenue section', () => {
    const order = widgets.map(w => w.key);
    expect(order.indexOf('dashboardStats')).toBeLessThan(order.indexOf('quickActions'));
    expect(order.indexOf('quickActions')).toBeLessThan(order.indexOf('revenueHeader'));
  });

  it('uses only widget types that exist', () => {
    const known: WidgetType[] = [
      'PROFILE_SUMMARY',
      'SECTION_HEADER',
      'APPROVALS_BANNER',
      'BRANCH_INSIGHTS',
      'BRANCH_SHEETS',
      'CALL_STATUS',
      'TELECALLER_OVERVIEW',
      'TASK_LIST',
      'QUICK_ACTIONS',
      'REVENUE_OVERVIEW',
      'LEAD_SOURCES',
      'WALKIN_SUMMARY',
      'CALL_CENTER',
      'STOCK_ALERTS',
    ];
    widgets.forEach(w => expect(known).toContain(w.type));
  });
});
