import type { ServerPopup } from '../../dailyBrief/model/serverBrief';
import type { RevenuePoint } from './chart';

/** Everything the dashboard shows about the manager */
export interface EmployeeProfile {
  clinicName: string;
  firstName: string;
  fullName: string;
  role: string;
  onDuty: boolean;

  employeeId: string;
  branchCode: string;
  /** ISO date, e.g. "2024-01-15" */
  joined: string;

  phone: string;
  email: string;
  extension: string;

  emergencyName: string;
  emergencyRelation: string;
  emergencyPhone: string;

  qualification: string;
  licenseNo: string;
  /** ISO date, e.g. "2027-01-10" */
  licenseExpiry: string;
  experience: string;

  branchName: string;
  city: string;
  branchType: string;
  workingDays: string;
  workingHours: string;
  reportsTo: string;

  accessRole: string;
  permissions: string;
  twoFactor: boolean;
  lastLogin: string;
}

export interface ManagerNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  /** Set = tapping opens the Approvals screen on that tab */
  approvalType?: 'leave' | 'bill' | 'product';
  /** What a tap opens, the same fields as in a push message (docs/PUSH_NOTIFICATIONS.md). Not set = only marked as read. */
  type?: string;
  chatType?: string;
  branchId?: string | number;
  senderId?: string | number;
  senderName?: string;
  senderRole?: string;
}

/** Today's numbers for the branch (replace with your API response) */
export interface DashboardStats {
  staffTotal: number;
  staffPresent: number;
  staffOnLeave: number;
  staffLate: number;

  walkInsToday: number;
  walkInsNew: number;
  walkInsReturning: number;
  walkInsYesterday: number;

  billsGenerated: number;
  billsPending: number;
  billsCancelled: number;

  /** Treatments / products are optional: their cards show only when the API sends them */
  treatmentsDone?: number;
  treatmentsInProgress?: number;
  treatmentsScheduled?: number;

  productsSold?: number;
  productsLowStock?: number;
  productsOutOfStock?: number;

  paymentCollected: number;
  paymentCash: number;
  paymentCard: number;
  paymentUpi: number;
  paymentDue: number;

  /**
   * Optional: used by the dashboard insight cards.
   * PROPOSED API fields (not confirmed with the backend). A card shows "—" until its field arrives.
   * Field names are mapped where the dashboard API is connected (registry/dataSources.ts).
   */
  billsAmount?: number;
  leadsNew?: number;
  leadsConvertedPercent?: number;
  appointmentsTotal?: number;
  appointmentsToday?: number;
  stockValue?: number;
  /** Leads by source (Instagram, Facebook, ...) for the Lead sources card */
  leadSources?: LeadSource[];
  /** "Revenue and growth overview" (chart + 4 cards). Proposed API field, see BranchRevenue. */
  revenue?: BranchRevenue;

  /**
   * Optional dashboard sections. PROPOSED API fields (not confirmed with the backend).
   * A section whose data is missing is hidden.
   */
  /** Walk-ins who became customers today */
  walkInsConverted?: number;
  /** Payment received from walk-ins today */
  walkInPayment?: { amount: number; paidCount: number };
  callCenter?: CallCenterStats;
  stockAlerts?: StockAlerts;
}

/** "Call Center" section */
export interface CallCenterStats {
  calls: { total: number; answered: number; missed: number; avgTalkSeconds: number };
  team: { available: number; offline: number; away: number };
}

export interface StockLowItem {
  id: string;
  name: string;
  /** Store / city */
  location?: string;
  quantity: number;
  /** The minimum level the quantity is compared with (e.g. 10) */
  min: number;
}

export interface StockExpiringItem {
  id: string;
  name: string;
  location?: string;
  batch?: string;
  units: number;
  /** ISO date, e.g. "2026-11-25" */
  expiryDate: string;
}

/**
 * "Stock Alerts" section. Every part is optional and shown only when it is sent:
 * the value card, the Low stock / Expiring tiles, and the Running low / Expiring soon lists.
 */
export interface StockAlerts {
  value?: number;
  units?: number;
  products?: number;
  /** "below 10" */
  lowThreshold?: number;
  /** "30 days" */
  expiryWindowDays?: number;
  lowStock?: StockLowItem[];
  expiring?: StockExpiringItem[];
}

/** One row of the Lead sources card. PROPOSED API shape (not confirmed with the backend). */
export interface LeadSource {
  name: string;
  count: number;
}

/**
 * Revenue and growth overview. PROPOSED API shape (not confirmed with the backend).
 * Until the API sends it, the chart is empty and the cards show "—".
 * Mapped where the dashboard API is connected (registry/dataSources.ts).
 */
export interface BranchRevenue {
  /** Oldest first, e.g. one point per month */
  series: RevenuePoint[];
  totalIncome: { amount: number; count: number };
  totalExpense: { amount: number; count: number };
  profitMargin: { percent: number; count: number };
  toCollect: { amount: number; count: number };
}

export type RecordTone = 'green' | 'orange' | 'red' | 'blue' | 'gray';

/** One line in the full details list of a section */
export interface SectionRecord {
  id: string;
  title: string;
  subtitle: string;
  /** Right side text (amount, time, qty...) */
  value?: string;
  status?: { label: string; tone: RecordTone };
}

/** One KPI tile from the dashboard API (kpis.items) */
export interface DashboardKpi {
  key: string;
  label: string;
  value: string;
  /** small text under the label (optional) */
  caption?: string;
  tint: string;
  icon: string;
  /** screen to open on tap (a Routes name) */
  route?: string;
}

/** The signed-in user's attendance today (my_day) */
export interface DashboardMyDay {
  marked: boolean;
  checkedOut: boolean;
  checkIn: string | null;
  checkOut: string | null;
  /** optional: shown as tiles only when the API sends them */
  followUpsDue?: number;
  appointmentsToday?: number;
}

/**
 * What the dashboard widgets read: GET {role_id}/dashboard (keys arrive camelCase).
 *  { greeting, profile, my_day, unread_notifications, kpis: { title, items[] }, widgets[], quick_actions[] }
 * Every part is optional: a widget draws only what the API sent.
 * `stats` is for the older numbers cards (revenue, walk-ins, stock...) and is absent until the API sends it.
 */
export interface DashboardData {
  greeting?: string;
  profile?: string;
  myDay?: DashboardMyDay;
  kpis?: { title?: string; items: DashboardKpi[] };
  stats?: DashboardStats;
  pendingApprovals?: number;
  /** Popup after the app opens. Contract: docs/EMPLOYEE_ONBOARDING_API.md */
  popup?: ServerPopup | null;
  unreadNotifications?: number;
  /** Tiles of the dashboard and icons of the Quick button. An empty list = none. */
  quickActions?: unknown;
}

export type DetailIconName =
  | 'attendance'
  | 'walkIn'
  | 'bill'
  | 'treatment'
  | 'product'
  | 'payment';

export type DetailTint = 'primary' | 'blue' | 'orange' | 'purple' | 'green' | 'pink';

export interface DetailRow {
  label: string;
  value: string;
}

/** One row in the "Branch details" list */
export interface DetailSection {
  key: string;
  title: string;
  icon: DetailIconName;
  tint: DetailTint;
  /** Number shown on the right */
  value: string;
  /** Small line under the title */
  caption: string;
  rows: DetailRow[];
}

export type EditableContact = Pick<EmployeeProfile, 'phone' | 'email' | 'extension'>;

export interface LicenseStatus {
  daysLeft: number;
  expired: boolean;
  /** Show the alert card (expired or within LICENSE_WARNING_DAYS) */
  showAlert: boolean;
}

/** Which bottom sheet is open */
export type DashboardSheet = 'none' | 'idCard' | 'edit';

export type RevenueMetricKey = 'totalIncome' | 'totalExpense' | 'profitMargin' | 'toCollect';
export type RevenueMetricTint = 'blue' | 'orange' | 'purple' | 'green' | 'pink';

/** One of the four stat cards under the revenue chart */
export interface RevenueMetric {
  key: RevenueMetricKey;
  label: string;
  value: string;
  caption: string;
  tint: RevenueMetricTint;
}
