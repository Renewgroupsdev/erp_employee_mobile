import type { Permission } from '../../../core/permissions';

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
  /** Every listed permission is needed, otherwise the widget is not rendered */
  requires?: readonly Permission[];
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
 * new customers, stock value). Source must return `{ stats: BranchStats }`.
 */
export interface BranchInsightsWidget extends BaseWidget {
  type: 'BRANCH_INSIGHTS';
  /** Key of a data source in registry/dataSources.ts */
  source: string;
}

/** Branch manager ID card + edit contact sheets */
export interface BranchSheetsWidget extends BaseWidget {
  type: 'BRANCH_SHEETS';
}

/** Slim "Call status ● Online / Offline" strip for the header. Source must return TelecallerStats. */
export interface CallStatusWidget extends BaseWidget {
  type: 'CALL_STATUS';
  /** Key of a data source in registry/dataSources.ts */
  source: string;
}

/**
 * Telecaller metric tiles. Source must return TelecallerStats.
 *  - group "day":  My day (calls, follow-ups, appointments, ...), 3 per row
 *  - group "work": My work (task completion, days present, leave left, last payslip), 2 per row
 */
export interface TelecallerOverviewWidget extends BaseWidget {
  type: 'TELECALLER_OVERVIEW';
  /** Key of a data source in registry/dataSources.ts */
  source: string;
  settings: { group: 'day' | 'work' };
}

/**
 * "Income by month" chart (Income / Expense toggle), a Key insight sentence and four stat cards
 * (total income, total expense, profit margin, to collect).
 * Source must return `{ stats: BranchStats }` (`stats.revenue`).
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
 * Source must return `{ stats: BranchStats }` (`stats.leadSources`).
 */
export interface LeadSourcesWidget extends BaseWidget {
  type: 'LEAD_SOURCES';
  /** Key of a data source in registry/dataSources.ts */
  source: string;
}


/**
 * Card listing the first few tasks (name + date) and a "View all" button.
 * Source must return TelecallerStats (`tasks`).
 */
export interface TaskListWidget extends BaseWidget {
  type: 'TASK_LIST';
  /** Key of a data source in registry/dataSources.ts */
  source: string;
  settings: { maxItems: number; viewAllLabel?: string };
}

/**
 * Where a quick action takes the user.
 * 'soon' = the screen is not built yet: shows a "coming soon" message.
 */
export type QuickActionTarget =
  | { type: 'tab'; tab: string }
  | { type: 'route'; route: 'Notifications' | 'Profile' | 'AttendanceHistory' | 'Approvals' | 'Leads' | 'FollowUps' | 'Appointments' }
  | { type: 'soon' };

export interface QuickAction {
  key: string;
  label: string;
  /** Key of ICON_REGISTRY (navigation/dynamic/iconRegistry.tsx) */
  icon: string;
  /** Accent color of the tile (theme colors) */
  tint?: 'primary' | 'blue' | 'orange' | 'purple' | 'green' | 'pink';
  target: QuickActionTarget;
  /** The action is hidden unless every listed permission is granted */
  requires?: readonly Permission[];
}

/** Tiles that open a tab or screen. Needs no data source. */
export interface QuickActionsWidget extends BaseWidget {
  type: 'QUICK_ACTIONS';
  settings: {
    actions: readonly QuickAction[];
    /** 2 (default): wide tiles. 3 or 4: small icon-over-label tiles. */
    columns?: 2 | 3 | 4;
    /** true: the tiles sit in their own fixed-height panel that scrolls (instead of growing the page) */
    scrollable?: boolean;
    /** Height of the scrollable panel (default 260) */
    maxHeight?: number;
  };
}

/** Add a new widget: define its config here, add it to this union and to WIDGET_REGISTRY */
export type DashboardWidgetConfig =
  | StockAlertsWidget
  | CallCenterWidget
  | WalkInsWidget
  | LeadSourcesWidget
  | RevenueOverviewWidget
  | TaskListWidget
  | CallStatusWidget
  | TelecallerOverviewWidget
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
}
