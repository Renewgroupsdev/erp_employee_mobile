import { AccessData, accessAllows, parseQuick, ServerQuickAction, ServerWidget } from '../../../core/access/accessStore';
import { roleAllowed, RoleGroup } from '../model/roles';
import { DashboardConfig, DashboardWidgetConfig, QuickAction, QuickActionTarget, WidgetPlacement, WidgetType } from '../types/DashboardTypes';

const PLACEMENTS: readonly string[] = ['header', 'fixed', 'scroll', 'overlay', 'hidden'];
const TINTS: readonly string[] = ['primary', 'blue', 'orange', 'purple', 'green', 'pink'];
const ROUTES: readonly string[] = ['Notifications', 'Profile', 'AttendanceHistory', 'Approvals', 'Leads', 'FollowUps', 'Appointments', 'Customers', 'HRManagement', 'CallCenter', 'Branch', 'Franchise', 'AddLead', 'AddAppointment', 'EmployeeForm', 'Inventory', 'Treatments', 'Chat', 'Onboarding'];

/**
 * Every widget type the app can draw. The mapped type fails the build when a widget type is added
 * to DashboardWidgetConfig and not listed here (so the registry and this list never drift apart).
 * Kept free of component imports so this file stays light.
 */
const KNOWN_TYPES: Record<WidgetType, true> = {
  APPROVAL_HUB: true, MY_DAY: true, KPI_STRIP: true, TEAM_ATTENDANCE: true, STOCK_ALERTS: true, CALL_CENTER: true,
  WALKIN_SUMMARY: true, LEAD_SOURCES: true, REVENUE_OVERVIEW: true, QUICK_ACTIONS: true, PROFILE_SUMMARY: true,
  SECTION_HEADER: true, APPROVALS_BANNER: true, BRANCH_INSIGHTS: true, BRANCH_SHEETS: true,
};
const isKnownType = (type: string) => Object.prototype.hasOwnProperty.call(KNOWN_TYPES, type);

const toTarget = (a: ServerQuickAction): QuickActionTarget => {
  if (a.route && ROUTES.includes(a.route)) {
    return { type: 'route', route: a.route as Extract<QuickActionTarget, { type: 'route' }>['route'] };
  }
  if (a.tab) {
    return { type: 'tab', tab: a.tab };
  }
  return { type: 'soon' };
};

/** Server quick actions -> the app's QuickAction (only the ones this user's permissions allow) */
export const serverQuickActions = (
  access: AccessData | null,
  list: readonly ServerQuickAction[] = access?.quickActions ?? [],
): readonly QuickAction[] =>
  list
    .filter(a => accessAllows(access, a.permission))
    .map(a => ({
      key: a.key,
      label: a.label,
      icon: a.icon ?? 'grid',
      tint: (TINTS.includes(a.tint ?? '') ? a.tint : 'primary') as QuickAction['tint'],
      target: toTarget(a),
    }));

/**
 * The quick actions to show. `sent` = `quick_actions` of GET dashboard: it decides, and an empty list means none.
 * Not sent: the list of login / bootstrap. Not there either: `builtIn`.
 */
export const resolveQuickActions = (
  sent: unknown,
  access: AccessData | null,
  builtIn: readonly QuickAction[],
): readonly QuickAction[] =>
  Array.isArray(sent) ? serverQuickActions(access, parseQuick(sent)) : access?.quickActions.length ? serverQuickActions(access) : builtIn;

/**
 * The widgets of the dashboard.
 * - The server sent a widget list: use exactly that (known types only, permission checked).
 *   A widget without its own settings / data source borrows them from the built-in widget of the same type.
 * - Otherwise: the built-in widgets of the config, filtered by role group.
 */
export const resolveWidgets = (
  config: DashboardConfig,
  access: AccessData | null,
  role: RoleGroup,
): readonly DashboardWidgetConfig[] => {
  if (!access || access.widgets.length === 0) {
    return config.widgets.filter(w => roleAllowed(w.roles, role));
  }
  const built: DashboardWidgetConfig[] = [];
  access.widgets.forEach((spec: ServerWidget, i) => {
    if (!isKnownType(spec.type) || !accessAllows(access, spec.permission)) {
      return;
    }
    const base = config.widgets.find(w => w.type === spec.type);
    const baseSettings = base && 'settings' in base ? (base.settings as object) : {};
    const widget = {
      key: spec.key ?? `${spec.type}-${i}`,
      type: spec.type,
      // The profile card is built for the header: whatever placement the server sends, it stays there
      placement: (spec.type === 'PROFILE_SUMMARY'
        ? 'header'
        : PLACEMENTS.includes(spec.placement ?? '') ? spec.placement : base?.placement ?? 'scroll') as WidgetPlacement,
      ...(spec.source ?? (base && 'source' in base ? base.source : undefined) ? { source: spec.source ?? (base as { source?: string }).source } : {}),
      settings: { ...baseSettings, ...(spec.settings ?? {}) },
    };
    built.push(widget as unknown as DashboardWidgetConfig);
  });
  return built;
};
