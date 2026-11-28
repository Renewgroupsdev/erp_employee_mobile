import { KNOWN_ROLES, KnownRole } from '../src/core/auth/roles';
import { ROLE_PERMISSIONS } from '../src/core/permissions/rolePermissions';
import { getDashboardQuickActions } from '../src/features/dashboard/registry/dashboardRegistry';
import {
  arcPoint,
  computeFanArc,
  computeFanLayout,
  computeSweepOffsets,
  MAX_FAN_ITEMS,
  QUICK_SLOT,
  slotOfRoute,
} from '../src/navigation/components/quickFanLayout';
import { ROLE_NAV_CONFIGS } from '../src/navigation/dynamic/navConfigPresets';
import { resolveNavConfig } from '../src/navigation/dynamic/resolveNavConfig';

const ITEM = 54;
const MARGIN = 10;
const grantedFor = (role: KnownRole) => new Set<string>(ROLE_PERMISSIONS[role]);
const labels = (actions: readonly { label: string }[]) => actions.map(a => a.label);

describe('quick action fan: curve geometry', () => {
  it('returns nothing for no items and the apex for one item', () => {
    expect(computeFanLayout({ count: 0, width: 360, itemSize: ITEM })).toEqual([]);
    expect(computeFanLayout({ count: 1, width: 360, itemSize: ITEM })).toEqual([{ x: 180, y: -168 }]);
  });

  it.each([2, 3, 4, 5, 6])('%i items: symmetric, middle highest, ends lowest', count => {
    const points = computeFanLayout({ count, width: 360, itemSize: ITEM });
    expect(points).toHaveLength(count);

    points.forEach((p, i) => {
      const mirror = points[count - 1 - i];
      expect(p.x + mirror.x).toBeCloseTo(360, 5);
      expect(p.y).toBeCloseTo(mirror.y, 5);
    });

    for (let i = 1; i < count; i++) {
      expect(points[i].x).toBeGreaterThan(points[i - 1].x);
    }
    const highest = Math.min(...points.map(p => p.y));
    expect(points[0].y).toBeGreaterThanOrEqual(highest);
    expect(points[count - 1].y).toBeGreaterThanOrEqual(highest);
  });

  it.each([320, 360, 412, 768])('width %i: every item stays on screen and above the bar', width => {
    [3, 4, 6].forEach(count => {
      computeFanLayout({ count, width, itemSize: ITEM }).forEach(p => {
        expect(p.x).toBeGreaterThanOrEqual(MARGIN + ITEM / 2 - 0.01);
        expect(p.x).toBeLessThanOrEqual(width - MARGIN - ITEM / 2 + 0.01);
        expect(p.y + ITEM / 2).toBeLessThan(0);
      });
    });
  });

  it('neighbouring items never overlap (even 6 items on a narrow phone)', () => {
    [320, 360, 412].forEach(width => {
      const points = computeFanLayout({ count: 6, width, itemSize: ITEM });
      for (let i = 1; i < points.length; i++) {
        const gap = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
        expect(gap).toBeGreaterThanOrEqual(ITEM + 6);
      }
    });
  });
});

describe('quick action fan: clockwise sweep animation', () => {
  const arc = computeFanArc({ count: 5, width: 360, itemSize: ITEM });

  it('the last offset is the item resting in place', () => {
    arc.angles.forEach(angle => {
      const offsets = computeSweepOffsets(arc, angle);
      expect(offsets[offsets.length - 1]).toEqual({ dx: 0, dy: 0 });
    });
  });

  it('every item starts at the LEFT end of the curve', () => {
    const left = arcPoint(arc, -arc.half);
    arc.angles.forEach(angle => {
      const end = arcPoint(arc, angle);
      const [start] = computeSweepOffsets(arc, angle);
      expect(end.x + start.dx).toBeCloseTo(left.x, 5);
      expect(end.y + start.dy).toBeCloseTo(left.y, 5);
    });
  });

  it('the leftmost item does not travel; items further right travel further', () => {
    const travel = arc.angles.map(angle => {
      const [start] = computeSweepOffsets(arc, angle);
      return Math.hypot(start.dx, start.dy);
    });
    expect(travel[0]).toBeCloseTo(0, 5);
    for (let i = 1; i < travel.length; i++) {
      expect(travel[i]).toBeGreaterThan(travel[i - 1]);
    }
  });

  it('moves clockwise: left to right, rising to the top then coming down', () => {
    const last = arc.angles[arc.angles.length - 1];
    const end = arcPoint(arc, last);
    const path = computeSweepOffsets(arc, last, 20).map(o => ({ x: end.x + o.dx, y: end.y + o.dy }));

    // x only ever increases (left to right)
    for (let i = 1; i < path.length; i++) {
      expect(path[i].x).toBeGreaterThanOrEqual(path[i - 1].x - 1e-9);
    }
    // it passes through the top of the curve (smaller y = higher) on the way
    const top = Math.min(...path.map(p => p.y));
    expect(top).toBeCloseTo(-arc.apexLift, 0);
  });

  it('stays on the curve the whole way (a circle around the curve centre)', () => {
    const centre = { x: arc.width / 2, y: -arc.apexLift + arc.radius };
    const last = arc.angles[arc.angles.length - 1];
    const end = arcPoint(arc, last);
    computeSweepOffsets(arc, last, 12).forEach(o => {
      const d = Math.hypot(end.x + o.dx - centre.x, end.y + o.dy - centre.y);
      expect(d).toBeCloseTo(arc.radius, 5);
    });
  });
});

describe('the Quick button loads the dashboard quick actions', () => {
  const TELECALLER = KNOWN_ROLES.TELECALLER;
  const MANAGER = KNOWN_ROLES.BRANCH_MANAGER;

  it('Branch Manager: the first six of its dashboard list fit the curve', () => {
    const actions = getDashboardQuickActions('branchManager', grantedFor(MANAGER), MAX_FAN_ITEMS);
    expect(labels(actions)).toEqual([
      'Leads',
      'Follow-ups',
      'Appointments',
      'Call center',
      'Stock',
      'Branch',
    ]);
  });

  it('is exactly the dashboard list when it is allowed to hold them all', () => {
    expect(getDashboardQuickActions('branchManager', grantedFor(MANAGER), 99)).toHaveLength(10);
  });

  it('Telecaller: its four dashboard actions, nothing more', () => {
    expect(
      labels(getDashboardQuickActions('telecaller', grantedFor(TELECALLER), MAX_FAN_ITEMS)),
    ).toEqual(['Leads', 'Follow-ups', 'Appointments', 'Call center']);
  });

  it('a role never gets what its permissions do not allow (no Stock / Branch / Approvals)', () => {
    const visible = labels(getDashboardQuickActions('branchManager', grantedFor(TELECALLER), 99));
    expect(visible).not.toContain('Stock');
    expect(visible).not.toContain('Branch');
    expect(visible).not.toContain('Approvals');
  });

  it('shows nothing without the dashboard permission, or for an unknown dashboard', () => {
    expect(getDashboardQuickActions('telecaller', new Set(['leads.view']), 6)).toEqual([]);
    expect(getDashboardQuickActions('nope', grantedFor(MANAGER), 6)).toEqual([]);
    expect(getDashboardQuickActions('restricted', grantedFor(MANAGER), 6)).toEqual([]);
  });
});

describe('bottom bar order: Home, Quick, Attendance, Profile', () => {
  const keys = (role: string) => resolveNavConfig({ role_name: role }).tabs.map(t => t.key);

  it('both roles have Home, Attendance, Profile as tabs, with Quick after Home', () => {
    expect(keys('Branch Manager')).toEqual(['home', 'attendance', 'profile']);
    expect(keys('Telecaller')).toEqual(['home', 'attendance', 'profile']);
    expect(QUICK_SLOT).toBe(1);
  });

  it('the preset tabs match the resolved tabs', () => {
    Object.values(ROLE_NAV_CONFIGS).forEach(config => {
      expect(config.tabs.map(t => t.key)).toEqual(['home', 'attendance', 'profile']);
    });
  });

  it('the notch slot counts the Quick button: Home 0, Quick 1, Attendance 2, Profile 3', () => {
    expect([0, 1, 2].map(i => slotOfRoute(i, true))).toEqual([0, 2, 3]);
  });

  it('without a Quick button the slots are just the tab positions', () => {
    expect([0, 1, 2].map(i => slotOfRoute(i, false))).toEqual([0, 1, 2]);
  });
});
