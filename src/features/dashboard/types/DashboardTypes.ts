import type { RoleGroup } from '../model/roles';

/**
 * Where a widget is drawn on the dashboard screen:
 *  - header:  inside the white header card, under the menu / logo / bell row
 *  - fixed:   in the content area, stays in place
 *  - scroll:  in the scrolling area (pull to refresh)
 *  - overlay: draws no layout (sheets, modals)
 *  - hidden: never drawn on the dashboard; the config only carries data (e.g. the quick actions
 *    that the bottom bar's Quick button reads)
 */
export type WidgetPlacement = 'header' | 'fixed' | 'scroll' | 'overlay' | 'hidden';

interface BaseWidget {
  /** Unique inside one dashboard config */
  key: string;
  placement: WidgetPlacement;
  /** Only these role groups see the widget (no list = every role). See model/roles.ts */
  roles?: readonly RoleGroup[];
}

/** Name + role + info chips (from the logged-in user) */
export interface ProfileSummaryWidget extends BaseWidget {
  type: 'PROFILE_SUMMARY';
}

/** Section title row, e.g. "Branch details  [Today]" */
export interface SectionHeaderWidget extends BaseWidget {
  type: 'SECTION_HEADER';
  settings: { title: string; chip?: string };
}

/** Entry card to the Approvals screen */
export interface ApprovalsBannerWidget extends BaseWidget {
  type: 'APPROVALS_BANNER';
}

/**
 * The six infographic insight cards (collection, sales billed, new leads, appointments,
 * new customers, stock value). Source must return `{ stats: DashboardStats }`.
 */
export interface BranchInsightsWidget extends BaseWidget {
  type: 'BRANCH_INSIGHTS';
  /** Key of a data source in registry/dataSources.ts */
  source: string;
}

/** Employee ID card + edit contact sheets */
export interface BranchSheetsWidget extends BaseWidget {
  type: 'BRANCH_SHEETS';
}

/**
 * "Income by month" chart (Income / Expense toggle), a Key insight sentence and four stat cards
 * (total income, total expense, profit margin, to collect).
 * Source must return `{ stats: DashboardStats }` (`stats.revenue`).
 */
export interface RevenueOverviewWidget extends BaseWidget {
  type: 'REVENUE_OVERVIEW';
  /** Key of a data source in registry/dataSources.ts */
  source: string;
}

/** "Walk-in customers today": total, converted, payment received, new vs regular. */
export interface WalkInsWidget extends BaseWidget {
  type: 'WALKIN_SUMMARY';
  /** Key of a data source in registry/dataSources.ts */
  source: string;
}

/** "Call Center": answer rate, calls / missed / talk time, live team. Hidden without data. */
export interface CallCenterWidget extends BaseWidget {
  type: 'CALL_CENTER';
  /** Key of a data source in registry/dataSources.ts */
  source: string;
}

/**
 * "Stock Alerts": value, low stock / expiring tiles, and the dynamic "Running low" and
 * "Expiring soon" lists. Every part (and the whole section) is hidden when its data is missing.
 */
export interface StockAlertsWidget extends BaseWidget {
  type: 'STOCK_ALERTS';
  /** Key of a data source in registry/dataSources.ts */
  source: string;
}

/**
 * "Lead sources": donut + ranked list of leads by source.
 * Source must return `{ stats: DashboardStats }` (`stats.leadSources`).
 */
export interface LeadSourcesWidget extends BaseWidget {
  type: 'LEAD_SOURCES';
  /** Key of a data source in registry/dataSources.ts */
  source: string;
}


/**
 * Where a quick action takes the user.
 * 'soon' = the screen is not built yet: shows a "coming soon" message.
 */
export type QuickActionTarget =
  | { type: 'tab'; tab: string }
  | { type: 'route'; route: 'Notifications' | 'Profile' | 'AttendanceHistory' | 'Approvals' | 'Leads' | 'FollowUps' | 'Appointments' | 'Customers' | 'HRManagement' | 'CallCenter' | 'Branch' | 'Franchise' | 'AddLead' | 'AddAppointment' | 'EmployeeForm' | 'Inventory' | 'Treatments' | 'Chat' | 'Onboarding' }
  | { type: 'soon' };

export interface QuickAction {
  key: string;
  label: string;
  /** Key of ICON_REGISTRY (navigation/dynamic/iconRegistry.tsx) */
  icon: string;
  /** Accent color of the tile (theme colors) */
  tint?: 'primary' | 'blue' | 'orange' | 'purple' | 'green' | 'pink';
  target: QuickActionTarget;
}

/** Tiles that open a tab or screen. Needs no data source. */
export interface QuickActionsWidget extends BaseWidget {
  type: 'QUICK_ACTIONS';
  settings: {
    /** Built-in tiles. Used only when the server sends no quick actions: see useQuickActions. */
    actions: readonly QuickAction[];
    /** 2 (default): wide tiles. 3 or 4: small icon-over-label tiles. */
    columns?: 2 | 3 | 4;
    /** true: the tiles sit in their own fixed-height panel that scrolls (instead of growing the page) */
    scrollable?: boolean;
    /** Height of the scrollable panel (default 260) */
    maxHeight?: number;
  };
}

/** Approvals the role may decide: counts per type, the first requests with Approve / Reject */
export interface ApprovalHubWidget extends BaseWidget {
  type: 'APPROVAL_HUB';
}

/** The signed-in user's own day: attendance status, follow-ups due, appointments today */
export interface MyDayWidget extends BaseWidget {
  type: 'MY_DAY';
}

/** One KPI tile */
export interface KpiItem {
  key: string;
  label: string;
  value: string;
  caption?: string;
  tint: 'primary' | 'blue' | 'orange' | 'purple' | 'green' | 'pink';
  icon: string;
  route?: string;
}

/** Sideways row of KPI tiles for the role (data: the dashboard API, kpis.items) */
export interface KpiStripWidget extends BaseWidget {
  type: 'KPI_STRIP';
  /** items = the tiles (value, label, route...) the server sends; none = the tiles of the dashboard API */
  settings: { title: string; subtitle?: string; items?: readonly KpiItem[] };
}

/** Team attendance today: present / late / absent / on leave */
export interface TeamAttendanceWidget extends BaseWidget {
  type: 'TEAM_ATTENDANCE';
}

/** Add a new widget: define its config here, add it to this union and to WIDGET_REGISTRY */
export type DashboardWidgetConfig =
  | ApprovalHubWidget
  | MyDayWidget
  | KpiStripWidget
  | TeamAttendanceWidget
  | StockAlertsWidget
  | CallCenterWidget
  | WalkInsWidget
  | LeadSourcesWidget
  | RevenueOverviewWidget
  | QuickActionsWidget
  | ProfileSummaryWidget
  | SectionHeaderWidget
  | ApprovalsBannerWidget
  | BranchInsightsWidget
  | BranchSheetsWidget;

export type WidgetType = DashboardWidgetConfig['type'];

export type WidgetConfigOf<T extends WidgetType> = Extract<DashboardWidgetConfig, { type: T }>;

/** Props every widget component receives */
export interface WidgetProps<T extends WidgetType> {
  widget: WidgetConfigOf<T>;
}

export interface DashboardConfig {
  /** Same value as `dashboard` in a nav config */
  id: string;
  title: string;
  /** Order here = order on screen (within each placement) */
  widgets: readonly DashboardWidgetConfig[];
}

/** State of one data source (shared, so other screens can read it too) */
export interface SourceState<T = unknown> {
  data: T | null;
  loading: boolean;
  error: string | null;
  /** When `data` was last loaded OK (ms). Used to skip a reload while the data is fresh. */
  loadedAt?: number;
}
