/** HR Management: tabs and types (all data comes from the API) */
export const HR_TABS = [
  { key: 'employees', label: 'Employees', icon: 'users' },
  { key: 'attendance', label: 'Attendance', icon: 'attendance' },
  { key: 'leave', label: 'Leave & Permission', icon: 'calendar' },
  { key: 'recruitment', label: 'Recruitment', icon: 'user' },
  { key: 'payroll', label: 'Payroll & Payslips', icon: 'receipt' },
  { key: 'appraisals', label: 'Appraisals & Bonus', icon: 'idCard' },
  { key: 'tasks', label: 'Tasks & Tracking', icon: 'check' },
] as const;

export type HrTabKey = (typeof HR_TABS)[number]['key'];

export type EmployeeStatus = 'Active' | 'Onboarding' | 'On Notice';

export interface Employee {
  id: string;
  code: string;
  name: string;
  designation: string;
  department: string;
  branch: string;
  mobile: string;
  joined: string;
  monthlyGross: number;
  annualCtc: number;
  status: EmployeeStatus;
}

export const formatRupees = (n?: number | null) =>
  typeof n !== 'number' || Number.isNaN(n) ? '-' : '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

/* ---------- Employee detail (View action) ---------- */
export const DETAIL_TABS = [
  { key: 'overview', label: 'Overview', icon: 'idCard' },
  { key: 'salary', label: 'Salary', icon: 'receipt' },
  { key: 'attendance', label: 'Attendance', icon: 'attendance' },
  { key: 'leave', label: 'Leave', icon: 'calendar' },
  { key: 'payslips', label: 'Payslips', icon: 'receipt' },
  { key: 'appraisals', label: 'Appraisals & Bonus', icon: 'target' },
  { key: 'tasks', label: 'Tasks', icon: 'check' },
] as const;

export type DetailTabKey = (typeof DETAIL_TABS)[number]['key'];

export interface SalaryLine {
  label: string;
  monthly: number;
  /** earning / deduction / total rows are styled differently */
  kind: 'earning' | 'deduction' | 'total';
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = (d: Date) => `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
export interface EmployeeProfile {
  gender: string;
  dob: string;
  bloodGroup: string;
  secondaryMobile: string;
  email: string;
  emergency: string;
  address: string;
  employmentType: string;
  reportingTo: string;
  referral?: { source: string; referredBy: string; referrerMobile: string };
  statutory?: { pan: string; aadhaar: string; uan: string; bank: string; accountNo: string; ifsc: string };
  kyc?: { name: string; size: string }[];
}

export type AttendanceStatus = 'Present' | 'Late' | 'Half Day' | 'Absent' | 'On Leave';
export interface AttendanceRecord {
  date: string;
  day: string;
  dd: string;
  checkIn: string;
  checkOut: string;
  hours: string;
  status: AttendanceStatus;
  remarks: string;
}

export interface LeaveRequest {
  id: string;
  type: string;
  from: string;
  to: string;
  days: number;
  reason: string;
  status: 'Approved' | 'Pending' | 'Rejected';
}
export interface LeaveBalance {
  label: string;
  used: number;
  total: number;
}
export interface Payslip {
  id: string;
  month: string;
  paidDays: number;
  gross: number;
  deductions: number;
  net: number;
  status: 'Paid' | 'Draft';
}
export interface Appraisal {
  id: string;
  cycle: string;
  rating: number;
  kpi: number;
  incrementPct: number;
  oldGross: number;
  newGross: number;
  effective: string;
  status: 'Approved' | 'In review';
}
export interface Bonus {
  id: string;
  type: string;
  reason: string;
  payMonth: string;
  amount: number;
  status: 'Paid' | 'Scheduled';
}
export interface EmployeeTask {
  id: string;
  title: string;
  branch: string;
  due: string;
  status: 'Completed' | 'In progress' | 'Overdue';
  progress: number;
  metric: string;
}
/* ---------- Team attendance for one day ---------- */
export interface DayAttendance {
  employee: Employee;
  status: AttendanceStatus;
  checkIn: string;
  checkOut: string;
  hours: string;
}

export const dayLabel = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return { dd: String(d.getDate()), wk: d.toLocaleDateString('en-US', { weekday: 'short' }), full: fmtDate(d) };
};

/* ---------- Leave & Permission ---------- */
export type RequestKind = 'Leave' | 'Permission' | 'Notice';
export type RequestStatus = 'Pending' | 'Approved' | 'Rejected';

export interface LeaveRecord {
  id: string;
  reqNo: string;
  employeeId: string;
  kind: RequestKind;
  type: string;
  from: string;
  to: string;
  duration: string;
  reason: string;
  status: RequestStatus;
}

/* ---------- Recruitment ---------- */
export type ManpowerStatus = 'Pending' | 'Approved' | 'Rejected';

export interface ManpowerRequest {
  id: string;
  reqNo: string;
  designation: string;
  branch: string;
  department: string;
  positions: number;
  budgetMin: number;
  budgetMax: number;
  monthlyTotal: number;
  requestedBy: string;
  status: ManpowerStatus;
}

export interface Vacancy {
  id: string;
  title: string;
  branch: string;
  positions: number;
  applicants: number;
  posted: string;
  portals: string[];
}
export type CandidateStage = 'Applied' | 'Screening' | 'Interview' | 'Offer';
export interface Candidate {
  id: string;
  name: string;
  role: string;
  source: string;
  experience: string;
  mobile: string;
  stage: CandidateStage;
}
/* ---------- Payroll run ---------- */
export interface PayrollLine {
  employee: Employee;
  paidDays: number;
  workingDays: number;
  gross: number;
  bonus: number;
  lop: number;
  deductions: number;
  net: number;
}

/* ---------- Appraisals & Bonus: submitted -> admin approves -> HR releases ---------- */
export type FlowStatus = 'Submitted' | 'Approved' | 'Released' | 'Rejected';

export interface AppraisalRecord {
  id: string;
  employeeId: string;
  cycle: string;
  rating: number;
  kpi: number;
  incrementPct: number;
  effective: string;
  status: FlowStatus;
  createdAt?: string;
}
export interface BonusRecord {
  id: string;
  employeeId: string;
  type: string;
  reason: string;
  payMonth: string;
  amount: number;
  status: FlowStatus;
  createdAt?: string;
}

/* ---------- Server-driven create form (GET hr/<resource>/form) ---------- */
export interface FormFieldOption {
  value: string;
  label: string;
}
export interface FormField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'email' | 'phone' | 'select' | 'date' | 'switch';
  required?: boolean;
  placeholder?: string;
  options?: FormFieldOption[];
}
export interface FormSchema {
  fields: FormField[];
}
