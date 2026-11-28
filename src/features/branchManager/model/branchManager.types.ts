import type { RevenuePoint } from '../../dashboard/model/chart';

/** Everything the dashboard shows about the manager */
export interface BranchManagerProfile {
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
}

/** Today's numbers for the branch (replace with your API response) */
export interface BranchStats {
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
   * Field names are mapped in service/dashboardService.ts (mapDashboard).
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
 * Mapped in service/dashboardService.ts (mapDashboard).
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

/** GET branch-manager/sections/{key} */
export interface SectionRecordsResponse {
  success: boolean;
  message: string;
  data: {
    key: string;
    records: (Omit<SectionRecord, 'id'> & { id: string | number })[] | null;
  };
}

/** GET branch-manager/dashboard */
export interface DashboardResponse {
  success: boolean;
  message: string;
  data: {
    date: string;
    staff: { total: number; present: number; on_leave: number; late: number };
    /** `converted` and `payment` are proposed optional fields */
    walk_ins: {
      today: number;
      new: number;
      returning: number;
      yesterday: number;
      converted?: number;
      payment?: { amount: number; paid_count: number };
    };
    /** `amount` (total billed amount) is a proposed optional field */
    bills: { generated: number; pending: number; cancelled: number; amount?: number };
    payments: { collected: number; cash: number; card: number; upi: number; due: number };
    treatments?: { done: number; in_progress: number; scheduled: number };
    products?: { sold: number; low_stock: number; out_of_stock: number };
    /** Proposed optional fields for the insight cards (not confirmed with the backend) */
    leads?: { new: number; converted_percent: number };
    appointments?: { total: number; today?: number };
    stock?: { value: number };
    lead_sources?: { name: string; count: number }[];
    revenue?: {
      series: { label: string; income: number; expense: number }[];
      total_income: { amount: number; count: number };
      total_expense: { amount: number; count: number };
      profit_margin: { percent: number; count: number };
      to_collect: { amount: number; count: number };
    };
    /** Proposed optional sections (not confirmed with the backend) */
    call_center?: {
      calls: { total: number; answered: number; missed: number; avg_talk_seconds: number };
      team: { available: number; offline: number; away: number };
    };
    stock_alerts?: {
      value?: number;
      units?: number;
      products?: number;
      low_threshold?: number;
      expiry_window_days?: number;
      low_stock?: { id: string; name: string; location?: string; quantity: number; min: number }[];
      expiring?: {
        id: string;
        name: string;
        location?: string;
        batch?: string;
        units: number;
        expiry_date: string;
      }[];
    };
    pending_approvals?: number;
    unread_notifications?: number;
  };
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

export type EditableContact = Pick<BranchManagerProfile, 'phone' | 'email' | 'extension'>;

export interface LicenseStatus {
  daysLeft: number;
  expired: boolean;
  /** Show the alert card (expired or within LICENSE_WARNING_DAYS) */
  showAlert: boolean;
}

/** Which bottom sheet is open */
export type DashboardSheet = 'none' | 'idCard' | 'edit';
