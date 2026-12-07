/** HR Management: tabs, employee type and sample data (replace SAMPLE_EMPLOYEES with an API call later) */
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

export const SAMPLE_EMPLOYEES: readonly Employee[] = [
  { id: '1', code: 'RNG-EMP-1010', name: 'Thirumurugan', designation: 'HR', department: 'Operations', branch: 'Renew Madurai', mobile: '8545454545', joined: '26 Nov 2026', monthlyGross: 20000, annualCtc: 262200, status: 'Onboarding' },
  { id: '2', code: 'RNG-EMP-1008', name: 'Raja sathyavan.S', designation: 'Doctor', department: 'Operations', branch: 'Renew Madurai', mobile: '8526707525', joined: '01 Dec 2026', monthlyGross: 18000, annualCtc: 235980, status: 'Onboarding' },
  { id: '3', code: 'RNG-EMP-1009', name: 'ABI kumar', designation: 'Staff', department: 'SEO', branch: 'Renew Madurai', mobile: '8564554515', joined: '01 Dec 2026', monthlyGross: 25000, annualCtc: 318000, status: 'Onboarding' },
  { id: '4', code: 'RNG-EMP-1007', name: 'Varnalakshmi', designation: 'HR', department: 'HR', branch: 'Renew Madurai', mobile: '8656565656', joined: '20 Nov 2026', monthlyGross: 20000, annualCtc: 262200, status: 'Onboarding' },
];

export const formatRupees = (n: number) =>
  '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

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

/** Salary split from the monthly gross (same rules as the web screen: PF 12% of basic, ESI 0.75% of gross) */
export const buildSalary = (gross: number): SalaryLine[] => {
  const basic = Math.round(gross * 0.5);
  const hra = Math.round(gross * 0.2);
  const conveyance = Math.round(gross * 0.08);
  const special = gross - basic - hra - conveyance;
  const pf = Math.round(basic * 0.12);
  const esi = Math.round(gross * 0.0075);
  return [
    { label: 'Basic', monthly: basic, kind: 'earning' },
    { label: 'HRA', monthly: hra, kind: 'earning' },
    { label: 'Conveyance', monthly: conveyance, kind: 'earning' },
    { label: 'Special Allowance', monthly: special, kind: 'earning' },
    { label: 'Gross', monthly: gross, kind: 'total' },
    { label: 'PF (12% of basic)', monthly: pf, kind: 'deduction' },
    { label: 'ESI', monthly: esi, kind: 'deduction' },
    { label: 'Professional Tax', monthly: 0, kind: 'deduction' },
    { label: 'Net Take-home', monthly: gross - pf - esi, kind: 'total' },
  ];
};

export const getEmployee = (id: string) => SAMPLE_EMPLOYEES.find(e => e.id === id);


/* ---------- Mock data for the employee view (replace with API calls later) ---------- */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "today" for the mock data (the project date) */
export const MOCK_TODAY = new Date(2026, 11, 7);

const parseDate = (s: string) => {
  const [d, m, y] = s.split(' ');
  return new Date(Number(y), MONTHS.indexOf(m), Number(d));
};
const fmtDate = (d: Date) => `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
const pick = <T,>(list: readonly T[], seed: number) => list[seed % list.length];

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
  referral: { source: string; referredBy: string; referrerMobile: string };
  statutory: { pan: string; aadhaar: string; uan: string; bank: string; accountNo: string; ifsc: string };
  kyc: { name: string; size: string }[];
}

export const getEmployeeProfile = (e: Employee): EmployeeProfile => {
  const n = Number(e.id);
  const first = e.name.split(/[\s.]+/)[0].toLowerCase();
  return {
    gender: pick(['Male', 'Female', 'Male', 'Female'], n),
    dob: pick(['17 Mar 1994', '02 Aug 1996', '25 Jan 1992', '11 Nov 1998'], n),
    bloodGroup: pick(['O+', 'B+', 'A+', 'AB+'], n),
    secondaryMobile: '9' + String(800000000 + n * 1234567).slice(0, 9),
    email: `${first}@renew.in`,
    emergency: '9' + String(700000000 + n * 7654321).slice(0, 9) + ' (Family)',
    address: `${12 + n}, Anna Nagar, ${e.branch.replace('Renew ', '')}, Tamil Nadu 625020`,
    employmentType: 'Full Time',
    reportingTo: 'Dr. Karthik R',
    referral: { source: pick(['Employee Referral', 'Job Portal', 'Walk-in'], n), referredBy: pick(['Meena S', '-', 'Suresh K'], n), referrerMobile: pick(['9876501234', '-', '9444012345'], n) },
    statutory: {
      pan: `ABCPK${1000 + n * 37}${'DEFGH'[n % 5]}`,
      aadhaar: `XXXX XXXX ${4000 + n * 111}`,
      uan: `1012${3456789 + n * 101}`,
      bank: pick(['HDFC Bank', 'SBI', 'ICICI Bank', 'Canara Bank'], n),
      accountNo: `XXXXXX${5000 + n * 173}`,
      ifsc: pick(['HDFC0001234', 'SBIN0004321', 'ICIC0002468', 'CNRB0001357'], n),
    },
    kyc: [
      { name: 'Aadhaar card.pdf', size: '248 KB' },
      { name: 'PAN card.jpg', size: '112 KB' },
    ],
  };
};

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

/** Last working days from the joining date up to today (Sundays off) */
export const getAttendance = (e: Employee): AttendanceRecord[] => {
  const join = parseDate(e.joined);
  const out: AttendanceRecord[] = [];
  const d = new Date(MOCK_TODAY);
  let i = 0;
  while (out.length < 10 && d >= join) {
    if (d.getDay() !== 0) {
      const seed = Number(e.id) + i++;
      const status: AttendanceStatus =
        d.getTime() === MOCK_TODAY.getTime() ? 'Present' : pick(['Present', 'Present', 'Late', 'Present', 'Half Day', 'Present', 'Absent', 'On Leave'], seed);
      const off = status === 'Absent' || status === 'On Leave';
      const inT = status === 'Late' ? '10:12 AM' : '09:04 AM';
      const outT = status === 'Half Day' ? '01:30 PM' : '06:05 PM';
      out.push({
        date: fmtDate(d),
        day: d.toLocaleDateString('en-US', { weekday: 'short' }),
        dd: String(d.getDate()),
        checkIn: off ? '-' : inT,
        checkOut: off || d.getTime() === MOCK_TODAY.getTime() ? '-' : outT,
        hours: off ? '-' : status === 'Half Day' ? '4h 30m' : status === 'Late' ? '7h 53m' : '9h 01m',
        status,
        remarks: status === 'Late' ? 'Traffic' : status === 'On Leave' ? 'Casual leave' : '',
      });
    }
    d.setDate(d.getDate() - 1);
  }
  return out;
};

export interface LeaveRequest {
  id: string;
  type: string;
  from: string;
  to: string;
  days: number;
  reason: string;
  status: 'Approved' | 'Pending' | 'Rejected';
}
export const leaveBalances = [
  { label: 'Casual Leave', used: 1, total: 12 },
  { label: 'Sick Leave', used: 0, total: 8 },
  { label: 'Earned Leave', used: 0, total: 15 },
  { label: 'Comp Off', used: 0, total: 4 },
];
export const getLeaves = (_e: Employee): LeaveRequest[] => [
  { id: 'l1', type: 'Casual Leave', from: '03 Dec 2026', to: '03 Dec 2026', days: 1, reason: 'Family function', status: 'Approved' },
  { id: 'l2', type: 'Permission', from: '09 Dec 2026', to: '09 Dec 2026', days: 0, reason: 'Bank work (2 hrs)', status: 'Pending' },
  { id: 'l3', type: 'Sick Leave', from: '28 Nov 2026', to: '29 Nov 2026', days: 2, reason: 'Fever', status: 'Rejected' },
];

export interface Payslip {
  id: string;
  month: string;
  paidDays: number;
  gross: number;
  deductions: number;
  net: number;
  status: 'Paid' | 'Draft';
}
export const getPayslips = (e: Employee): Payslip[] => {
  const lines = buildSalary(e.monthlyGross);
  const ded = lines.filter(l => l.kind === 'deduction').reduce((s, l) => s + l.monthly, 0);
  const join = parseDate(e.joined);
  const novDays = join.getMonth() === 10 ? 30 - join.getDate() + 1 : 30;
  const mk = (id: string, month: string, days: number, status: Payslip['status']): Payslip => {
    const gross = Math.round((e.monthlyGross * days) / 30);
    const d = Math.round((ded * days) / 30);
    return { id, month, paidDays: days, gross, deductions: d, net: gross - d, status };
  };
  return [mk('p2', 'December 2026', 6, 'Draft'), mk('p1', 'November 2026', novDays, 'Paid')];
};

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
export const getAppraisals = (e: Employee): Appraisal[] => [
  { id: 'a1', cycle: 'Probation review 2027', rating: 4, kpi: 86, incrementPct: 10, oldGross: e.monthlyGross, newGross: Math.round(e.monthlyGross * 1.1), effective: '01 Jun 2027', status: 'In review' },
];
export const getBonuses = (e: Employee): Bonus[] => [
  { id: 'b1', type: 'Joining Bonus', reason: 'Welcome bonus', payMonth: 'Dec 2026', amount: Math.round(e.monthlyGross * 0.25), status: 'Scheduled' },
  { id: 'b2', type: 'Referral Bonus', reason: 'Referred a new hire', payMonth: 'Jan 2027', amount: 2000, status: 'Scheduled' },
];

export interface EmployeeTask {
  id: string;
  title: string;
  branch: string;
  due: string;
  status: 'Completed' | 'In progress' | 'Overdue';
  progress: number;
  metric: string;
}
export const getTasks = (e: Employee): EmployeeTask[] => [
  { id: 't1', title: 'Complete onboarding documents', branch: e.branch, due: '05 Dec 2026', status: 'Completed', progress: 100, metric: '5 / 5 documents' },
  { id: 't2', title: 'Clinic safety induction', branch: e.branch, due: '10 Dec 2026', status: 'In progress', progress: 60, metric: '3 / 5 modules' },
  { id: 't3', title: 'Shadow senior for 5 consultations', branch: e.branch, due: '04 Dec 2026', status: 'Overdue', progress: 20, metric: '1 / 5 sessions' },
  { id: 't4', title: 'Set up system login & training', branch: e.branch, due: '14 Dec 2026', status: 'In progress', progress: 40, metric: '2 / 5 steps' },
];

/** Whole months between joining and today */
export const tenureMonths = (e: Employee) => {
  const j = parseDate(e.joined);
  return Math.max(0, (MOCK_TODAY.getFullYear() - j.getFullYear()) * 12 + MOCK_TODAY.getMonth() - j.getMonth());
};

/* ---------- Team attendance for one day (mock) ---------- */
export interface DayAttendance {
  employee: Employee;
  status: AttendanceStatus;
  checkIn: string;
  checkOut: string;
  hours: string;
}

/** dayOffset 0 = today, 1 = yesterday ... */
export const getTeamAttendance = (employees: readonly Employee[], dayOffset: number): DayAttendance[] =>
  employees.map(employee => {
    const status: AttendanceStatus =
      dayOffset === 0 && Number(employee.id) % 4 === 0
        ? 'Late'
        : pick<AttendanceStatus>(['Present', 'Present', 'Late', 'Present', 'Half Day', 'Present', 'Absent', 'On Leave'], Number(employee.id) * 3 + dayOffset * 5);
    const off = status === 'Absent' || status === 'On Leave';
    const today = dayOffset === 0;
    return {
      employee,
      status,
      checkIn: off ? '-' : status === 'Late' ? '10:12 AM' : '09:04 AM',
      checkOut: off || today ? '-' : status === 'Half Day' ? '01:30 PM' : '06:05 PM',
      hours: off ? '-' : today ? 'Working' : status === 'Half Day' ? '4h 30m' : status === 'Late' ? '7h 53m' : '9h 01m',
    };
  });

export const dayLabel = (offset: number) => {
  const d = new Date(MOCK_TODAY);
  d.setDate(d.getDate() - offset);
  return { dd: String(d.getDate()), wk: d.toLocaleDateString('en-US', { weekday: 'short' }), full: fmtDate(d) };
};

/* ---------- Leave & Permission (mock) ---------- */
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

export const SAMPLE_REQUESTS: readonly LeaveRecord[] = [
  { id: 'r1', reqNo: 'LV-2026-0007', employeeId: '2', kind: 'Leave', type: 'Sick Leave', from: '07 Dec 2026', to: '08 Dec 2026', duration: '2 days', reason: 'Viral fever', status: 'Approved' },
  { id: 'r2', reqNo: 'LV-2026-0008', employeeId: '4', kind: 'Leave', type: 'Casual Leave', from: '12 Dec 2026', to: '13 Dec 2026', duration: '2 days', reason: 'Family function', status: 'Pending' },
  { id: 'r3', reqNo: 'LV-2026-0006', employeeId: '1', kind: 'Leave', type: 'Casual Leave', from: '03 Dec 2026', to: '03 Dec 2026', duration: '1 day', reason: 'Personal work', status: 'Approved' },
  { id: 'r4', reqNo: 'LV-2026-0004', employeeId: '3', kind: 'Leave', type: 'Earned Leave', from: '20 Nov 2026', to: '22 Nov 2026', duration: '3 days', reason: 'Trip', status: 'Rejected' },
  { id: 'r5', reqNo: 'PM-2026-0003', employeeId: '3', kind: 'Permission', type: 'Short Permission', from: '09 Dec 2026', to: '09 Dec 2026', duration: '2 hrs', reason: 'Bank work', status: 'Pending' },
  { id: 'r6', reqNo: 'PM-2026-0002', employeeId: '1', kind: 'Permission', type: 'Short Permission', from: '05 Dec 2026', to: '05 Dec 2026', duration: '1 hr', reason: 'Doctor visit', status: 'Approved' },
  { id: 'r7', reqNo: 'NT-2026-0001', employeeId: '2', kind: 'Notice', type: 'Resignation notice', from: '07 Dec 2026', to: '06 Jan 2027', duration: '30 days', reason: 'Higher studies', status: 'Pending' },
];

/** Leave taken so far per employee (mock) for the balance view */
export const getUsedLeave = (employeeId: string) => {
  const n = Number(employeeId);
  return { 'Casual Leave': n % 3, 'Sick Leave': n % 2, 'Earned Leave': 0, 'Comp Off': n % 2 };
};
export const LEAVE_TOTALS = { 'Casual Leave': 12, 'Sick Leave': 8, 'Earned Leave': 15, 'Comp Off': 4 } as const;

/* ---------- Recruitment (mock) ---------- */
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

export const SAMPLE_MANPOWER: readonly ManpowerRequest[] = [
  { id: 'm3', reqNo: 'MR-2026-0003', designation: 'Doctor', branch: 'Chennai', department: 'Clinical', positions: 2, budgetMin: 50000, budgetMax: 60000, monthlyTotal: 120000, requestedBy: 'Sathya', status: 'Pending' },
  { id: 'm2', reqNo: 'MR-2026-0002', designation: 'SEO Executive', branch: 'Renew Madurai', department: 'SEO', positions: 1, budgetMin: 18000, budgetMax: 25000, monthlyTotal: 25000, requestedBy: 'Sathya', status: 'Approved' },
  { id: 'm1', reqNo: 'MR-2026-0001', designation: 'Telecaller', branch: 'Bengaluru', department: 'Clinical', positions: 1, budgetMin: 18000, budgetMax: 25000, monthlyTotal: 25000, requestedBy: 'Sathya', status: 'Approved' },
];

export interface Vacancy {
  id: string;
  title: string;
  branch: string;
  positions: number;
  applicants: number;
  posted: string;
  portals: string[];
}
export const SAMPLE_VACANCIES: readonly Vacancy[] = [
  { id: 'v1', title: 'SEO Executive', branch: 'Renew Madurai', positions: 1, applicants: 1, posted: '02 Dec 2026', portals: ['LinkedIn', 'Naukri'] },
  { id: 'v2', title: 'Telecaller', branch: 'Bengaluru', positions: 1, applicants: 1, posted: '30 Nov 2026', portals: ['Indeed', 'Naukri'] },
];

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
export const SAMPLE_CANDIDATES: readonly Candidate[] = [
  { id: 'c1', name: 'Divya Lakshmi', role: 'SEO Executive', source: 'LinkedIn', experience: '2 yrs', mobile: '9876543210', stage: 'Interview' },
  { id: 'c2', name: 'Karthik Raj', role: 'Telecaller', source: 'Naukri', experience: '1 yr', mobile: '9765432109', stage: 'Screening' },
];

/* ---------- Payroll run (mock) ---------- */
export const PAYROLL_MONTHS = ['November 2026', 'December 2026'] as const;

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

export const getPayrollLines = (employees: readonly Employee[], monthIndex: number): PayrollLine[] =>
  employees.map(employee => {
    const join = parseDate(employee.joined);
    const workingDays = 30;
    const startDay = join.getMonth() === 10 + monthIndex && join.getFullYear() === 2026 ? join.getDate() : 1;
    const lastDay = monthIndex === 0 ? 30 : MOCK_TODAY.getDate();
    const lopDays = monthIndex === 1 && Number(employee.id) % 3 === 0 ? 1 : 0;
    const paidDays = Math.max(0, lastDay - startDay + 1 - lopDays);
    const gross = Math.round((employee.monthlyGross * (paidDays + lopDays)) / workingDays);
    const lop = Math.round((employee.monthlyGross * lopDays) / workingDays);
    const basic = Math.round((employee.monthlyGross * 0.5 * paidDays) / workingDays);
    const statutory = Math.round(basic * 0.12) + Math.round((gross - lop) * 0.0075);
    const bonus = monthIndex === 1 ? Math.round(employee.monthlyGross * 0.25) : 0;
    const deductions = statutory + lop;
    return { employee, paidDays, workingDays, gross, bonus, lop, deductions, net: gross + bonus - deductions };
  });

/* ---------- Appraisals & Bonus (mock): submitted -> admin approves -> HR releases ---------- */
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
}
export interface BonusRecord {
  id: string;
  employeeId: string;
  type: string;
  reason: string;
  payMonth: string;
  amount: number;
  status: FlowStatus;
}

export const SAMPLE_APPRAISALS: readonly AppraisalRecord[] = [
  { id: 'ap1', employeeId: '1', cycle: 'Probation 2027', rating: 4, kpi: 86, incrementPct: 10, effective: '01 Jun 2027', status: 'Submitted' },
  { id: 'ap2', employeeId: '2', cycle: 'Annual 2026', rating: 5, kpi: 94, incrementPct: 15, effective: '01 Jan 2027', status: 'Approved' },
  { id: 'ap3', employeeId: '3', cycle: 'Annual 2026', rating: 3, kpi: 72, incrementPct: 6, effective: '01 Jan 2027', status: 'Released' },
  { id: 'ap4', employeeId: '4', cycle: 'Probation 2027', rating: 2, kpi: 55, incrementPct: 0, effective: '01 Jun 2027', status: 'Rejected' },
];
export const SAMPLE_BONUSES: readonly BonusRecord[] = [
  { id: 'bn1', employeeId: '1', type: 'Joining Bonus', reason: 'Welcome bonus', payMonth: 'Dec 2026', amount: 5000, status: 'Submitted' },
  { id: 'bn2', employeeId: '2', type: 'Performance Bonus', reason: 'Top performer', payMonth: 'Dec 2026', amount: 8000, status: 'Approved' },
  { id: 'bn3', employeeId: '3', type: 'Referral Bonus', reason: 'Referred a new hire', payMonth: 'Nov 2026', amount: 2000, status: 'Released' },
];
