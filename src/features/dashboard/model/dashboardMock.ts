import { ApprovalRequest, getApprovals, setApprovals } from '../../approvals/model/approvalsStore';
import { DashboardData } from './dashboard.types';
import { RoleGroup } from './roles';

/** Sample numbers for every role dashboard. Replace with API data later. */

export const MOCK_DASHBOARD: DashboardData = {
  stats: {
    staffTotal: 4,
    staffPresent: 3,
    staffOnLeave: 1,
    staffLate: 1,
    walkInsToday: 12,
    walkInsNew: 7,
    walkInsReturning: 5,
    walkInsYesterday: 9,
    billsGenerated: 18,
    billsPending: 6,
    billsCancelled: 1,
    paymentCollected: 38400,
    paymentCash: 12400,
    paymentCard: 9000,
    paymentUpi: 17000,
    paymentDue: 9600,
    billsAmount: 48000,
    leadsNew: 14,
    leadsConvertedPercent: 21,
    appointmentsTotal: 22,
    appointmentsToday: 9,
    stockValue: 182000,
    leadSources: [
      { name: 'Instagram', count: 46 },
      { name: 'Facebook', count: 31 },
      { name: 'Walk-in', count: 24 },
      { name: 'Referral', count: 15 },
    ],
    revenue: {
      series: [
        { label: 'Jul', income: 310000, expense: 220000 },
        { label: 'Aug', income: 345000, expense: 236000 },
        { label: 'Sep', income: 362000, expense: 250000 },
        { label: 'Oct', income: 401000, expense: 268000 },
        { label: 'Nov', income: 436000, expense: 281000 },
        { label: 'Dec', income: 482000, expense: 300000 },
      ],
      totalIncome: { amount: 2336000, count: 412 },
      totalExpense: { amount: 1555000, count: 138 },
      profitMargin: { percent: 33, count: 6 },
      toCollect: { amount: 96000, count: 14 },
    },
    walkInsConverted: 5,
    walkInPayment: { amount: 21500, paidCount: 5 },
    callCenter: {
      calls: { total: 34, answered: 33, missed: 1, avgTalkSeconds: 52 },
      team: { available: 2, offline: 3, away: 0 },
    },
    stockAlerts: {
      value: 182000,
      units: 640,
      products: 38,
      lowThreshold: 10,
      expiryWindowDays: 30,
      lowStock: [
        { id: 's1', name: 'Vitamin C Serum', location: 'Madurai', quantity: 4, min: 10 },
        { id: 's2', name: 'Sunscreen SPF 50', location: 'Chennai', quantity: 6, min: 10 },
      ],
      expiring: [{ id: 'e1', name: 'Hydrating Mask', location: 'Madurai', batch: 'B-2207', units: 12, expiryDate: '2026-12-28' }],
    },
  },
  pendingApprovals: 5,
  unreadNotifications: 0,
};

const MOCK_APPROVALS: ApprovalRequest[] = [
  { id: 'ap-l1', type: 'leave', title: 'Casual Leave · 2 days', subtitle: '12 Dec – 13 Dec 2026', requestedBy: 'Varnalakshmi', time: '2h ago', highlight: '2 days', details: [{ label: 'Reason', value: 'Family function' }], status: 'pending' },
  { id: 'ap-l2', type: 'leave', title: 'Short permission · 2 hrs', subtitle: '09 Dec 2026', requestedBy: 'ABI kumar', time: '5h ago', highlight: '2 hrs', details: [{ label: 'Reason', value: 'Bank work' }], status: 'pending' },
  { id: 'ap-b1', type: 'bill', title: 'Bill discount · INV-1042', subtitle: 'Skin treatment package', requestedBy: 'Reception', time: '1h ago', highlight: '₹1,200', details: [{ label: 'Discount', value: '10%' }], status: 'pending' },
  { id: 'ap-b2', type: 'bill', title: 'Bill cancel · INV-1038', subtitle: 'Customer request', requestedBy: 'Reception', time: 'Yesterday', highlight: '₹3,400', details: [{ label: 'Reason', value: 'Duplicate bill' }], status: 'pending' },
  { id: 'ap-p1', type: 'product', title: 'Purchase · Vitamin C Serum', subtitle: 'Low stock refill', requestedBy: 'Inventory', time: 'Yesterday', highlight: '20 pcs', details: [{ label: 'Vendor', value: 'Glow Supplies' }], status: 'pending' },
];

/** Fills the shared approvals store once (so the dashboard hub and the Approvals screen agree) */
export const seedMockApprovals = () => {
  if (getApprovals().length === 0) {
    setApprovals(MOCK_APPROVALS);
  }
};

/** Counts for the HR approvals row (appraisal / bonus / manpower) */
export const MOCK_HR_PENDING = { appraisals: 1, bonus: 1, manpower: 1 };

/** The signed-in user's own day (all roles) */
export const MOCK_MY_DAY = {
  checkedIn: true,
  checkInTime: '09:04 AM',
  followUpsDue: 5,
  appointmentsToday: 3,
};

export interface KpiItem {
  key: string;
  label: string;
  value: string;
  caption: string;
  tint: 'primary' | 'blue' | 'orange' | 'purple' | 'green' | 'pink';
  icon: string;
  route?: 'Leads' | 'FollowUps' | 'Appointments' | 'Customers' | 'HRManagement' | 'Branch' | 'Franchise' | 'CallCenter' | 'Approvals';
}

/** "Necessary data" tiles for each role */
export const KPI_BY_ROLE: Record<RoleGroup, readonly KpiItem[]> = {
  admin: [
    { key: 'rev', label: 'Revenue (Dec)', value: '₹4.82L', caption: '+10% vs Nov', tint: 'green', icon: 'chart' },
    { key: 'branches', label: 'Active branches', value: '9 / 9', caption: '100% active', tint: 'blue', icon: 'building', route: 'Branch' },
    { key: 'franchise', label: 'Franchises', value: '4', caption: 'All active', tint: 'purple', icon: 'map', route: 'Franchise' },
    { key: 'staff', label: 'Staff present', value: '3 / 4', caption: '1 on leave', tint: 'orange', icon: 'users', route: 'HRManagement' },
    { key: 'payroll', label: 'Monthly payroll', value: '₹83,000', caption: 'Not run for Dec', tint: 'primary', icon: 'receipt', route: 'HRManagement' },
    { key: 'leads', label: 'Open leads', value: '128', caption: '21% converted', tint: 'pink', icon: 'target', route: 'Leads' },
  ],
  manager: [
    { key: 'coll', label: 'Collection today', value: '₹38,400', caption: '₹9,600 due', tint: 'green', icon: 'receipt' },
    { key: 'bills', label: 'Bills pending', value: '6', caption: '18 generated', tint: 'orange', icon: 'clock' },
    { key: 'walk', label: 'Walk-ins', value: '12', caption: '5 converted', tint: 'purple', icon: 'users', route: 'Customers' },
    { key: 'appt', label: 'Appointments', value: '9', caption: 'Today', tint: 'blue', icon: 'calendar', route: 'Appointments' },
    { key: 'staff', label: 'Staff present', value: '3 / 4', caption: '1 late', tint: 'primary', icon: 'attendance' },
    { key: 'stock', label: 'Low stock', value: '4', caption: '1 expiring', tint: 'pink', icon: 'box' },
  ],
  hr: [
    { key: 'emp', label: 'Employees', value: '4', caption: '4 onboarding', tint: 'blue', icon: 'users', route: 'HRManagement' },
    { key: 'present', label: 'Present today', value: '3 / 4', caption: '1 late', tint: 'green', icon: 'attendance', route: 'HRManagement' },
    { key: 'leave', label: 'On leave today', value: '1', caption: '2 requests pending', tint: 'orange', icon: 'calendar', route: 'HRManagement' },
    { key: 'vac', label: 'Open positions', value: '2', caption: '2 candidates', tint: 'purple', icon: 'user', route: 'HRManagement' },
    { key: 'pay', label: 'Payroll', value: 'Not run', caption: 'December 2026', tint: 'primary', icon: 'receipt', route: 'HRManagement' },
    { key: 'app', label: 'Appraisals', value: '1', caption: 'Awaiting action', tint: 'pink', icon: 'idCard', route: 'HRManagement' },
  ],
  telecaller: [
    { key: 'calls', label: 'Calls today', value: '14', caption: '13 answered', tint: 'blue', icon: 'phone', route: 'CallCenter' },
    { key: 'fu', label: 'Follow-ups due', value: '5', caption: '1 overdue', tint: 'orange', icon: 'clock', route: 'FollowUps' },
    { key: 'conv', label: 'Converted', value: '2', caption: 'This week', tint: 'green', icon: 'check', route: 'Leads' },
    { key: 'miss', label: 'Missed calls', value: '1', caption: 'Call back now', tint: 'pink', icon: 'refresh', route: 'CallCenter' },
    { key: 'talk', label: 'Avg talk time', value: '00:52', caption: 'Per answered call', tint: 'purple', icon: 'clock' },
    { key: 'leads', label: 'My leads', value: '35', caption: 'Assigned', tint: 'primary', icon: 'target', route: 'Leads' },
  ],
  staff: [
    { key: 'appt', label: 'My appointments', value: '3', caption: 'Today', tint: 'blue', icon: 'calendar', route: 'Appointments' },
    { key: 'cust', label: 'Customers served', value: '7', caption: 'This week', tint: 'green', icon: 'users', route: 'Customers' },
    { key: 'treat', label: 'Pending treatments', value: '2', caption: 'To complete', tint: 'orange', icon: 'clock', route: 'Customers' },
    { key: 'days', label: 'Days present', value: '22', caption: 'This month', tint: 'purple', icon: 'attendance' },
  ],
};
