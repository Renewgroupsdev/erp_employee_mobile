import { apiGet, apiList, apiPost, apiPut, ENDPOINTS, ListQuery, mockPage, Page, showDates } from '../../../core/api';
import {
  Appraisal,
  AppraisalRecord,
  AttendanceRecord,
  Bonus,
  BonusRecord,
  Candidate,
  CandidateStage,
  DayAttendance,
  Employee,
  EmployeeProfile,
  EmployeeTask,
  getAppraisals,
  getAttendance,
  getBonuses,
  getEmployeeProfile,
  getLeaves,
  getPayrollLines,
  getPayslips,
  getTasks,
  getTeamAttendance,
  LeaveRecord,
  LeaveRequest,
  leaveBalances,
  ManpowerRequest,
  PAYROLL_MONTHS,
  PayrollLine,
  Payslip,
  SAMPLE_APPRAISALS,
  SAMPLE_BONUSES,
  SAMPLE_CANDIDATES,
  SAMPLE_EMPLOYEES,
  SAMPLE_MANPOWER,
  SAMPLE_REQUESTS,
  SAMPLE_VACANCIES,
  Vacancy,
} from '../model/hr';

/** One row of the leave balance card */
export type LeaveBalance = (typeof leaveBalances)[number];

/**
 * HR DATA LAYER (roles: admin + hr; the team attendance list is also read by the manager's dashboard).
 * Contract: docs/API_COMPLETE_GUIDE.md -> "HR - ...".
 * true  = the sample data in model/hr.ts (screens keep working as today)
 * false = real API (ISO dates from the server are shown as "07 Dec 2026", like the mock)
 */
const USE_MOCK = true;

const emp = (e: Employee) => showDates(e, ['joined']);
const leave = (l: LeaveRecord) => showDates(l, ['from', 'to']);
const att = (a: AttendanceRecord) => showDates(a, ['date']);

/** Mock: find the employee a sub-list belongs to */
const employeeOf = (id: string) => SAMPLE_EMPLOYEES.find(e => e.id === id) ?? SAMPLE_EMPLOYEES[0];

export const HrService = {
  /* ---------- Employees ---------- */
  async employees(query?: ListQuery, signal?: AbortSignal): Promise<Page<Employee>> {
    if (USE_MOCK) {
      const rows = SAMPLE_EMPLOYEES.filter(e => !query?.status || e.status === query.status);
      return mockPage(rows, query, e => `${e.name} ${e.code} ${e.designation} ${e.mobile}`);
    }
    return apiList<Employee>(ENDPOINTS.HR_EMPLOYEES, query, { signal, map: emp });
  },

  async employee(id: string, signal?: AbortSignal): Promise<Employee | undefined> {
    if (USE_MOCK) {
      return SAMPLE_EMPLOYEES.find(e => e.id === id);
    }
    return apiGet<Employee>(ENDPOINTS.hrEmployee(id), { signal, map: emp });
  },

  async profile(id: string, signal?: AbortSignal): Promise<EmployeeProfile> {
    if (USE_MOCK) {
      return getEmployeeProfile(employeeOf(id));
    }
    return apiGet<EmployeeProfile>(ENDPOINTS.hrEmployeePart(id, 'profile'), { signal });
  },

  async employeeAttendance(id: string, query?: ListQuery, signal?: AbortSignal): Promise<Page<AttendanceRecord>> {
    if (USE_MOCK) {
      return mockPage(getAttendance(employeeOf(id)), { perPage: 100, ...query });
    }
    return apiList<AttendanceRecord>(ENDPOINTS.hrEmployeePart(id, 'attendance'), query, { signal, map: att });
  },

  async payslips(id: string, signal?: AbortSignal): Promise<Page<Payslip>> {
    if (USE_MOCK) {
      return mockPage(getPayslips(employeeOf(id)), { perPage: 100 });
    }
    return apiList<Payslip>(ENDPOINTS.hrEmployeePart(id, 'payslips'), undefined, { signal });
  },

  async employeeLeaves(id: string, signal?: AbortSignal): Promise<{ items: LeaveRequest[]; balances: LeaveBalance[] }> {
    if (USE_MOCK) {
      return { items: getLeaves(employeeOf(id)), balances: leaveBalances };
    }
    return apiGet<{ items: LeaveRequest[]; balances: LeaveBalance[] }>(ENDPOINTS.hrEmployeePart(id, 'leaves'), { signal });
  },

  async employeeAppraisals(id: string, signal?: AbortSignal): Promise<{ items: Appraisal[]; bonuses: Bonus[] }> {
    if (USE_MOCK) {
      const e = employeeOf(id);
      return { items: getAppraisals(e), bonuses: getBonuses(e) };
    }
    return apiGet<{ items: Appraisal[]; bonuses: Bonus[] }>(ENDPOINTS.hrEmployeePart(id, 'appraisals'), { signal });
  },

  async employeeTasks(id: string, signal?: AbortSignal): Promise<Page<EmployeeTask>> {
    if (USE_MOCK) {
      return mockPage(getTasks(employeeOf(id)), { perPage: 100 });
    }
    return apiList<EmployeeTask>(ENDPOINTS.hrEmployeePart(id, 'tasks'), undefined, { signal });
  },

  /* ---------- Team attendance (dayOffset 0 = today, 1 = yesterday ...) ---------- */
  async teamAttendance(dayOffset: number, query?: ListQuery, signal?: AbortSignal): Promise<Page<DayAttendance>> {
    if (USE_MOCK) {
      return mockPage(getTeamAttendance(SAMPLE_EMPLOYEES, dayOffset), { perPage: 100, ...query }, r => r.employee.name);
    }
    const d = new Date();
    d.setDate(d.getDate() - dayOffset);
    const date = `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
    return apiList<DayAttendance>(ENDPOINTS.HR_ATTENDANCE, { ...query, date }, { signal });
  },

  /* ---------- Leave & permission ---------- */
  async leaveRequests(query?: ListQuery, signal?: AbortSignal): Promise<Page<LeaveRecord>> {
    if (USE_MOCK) {
      const rows = SAMPLE_REQUESTS.filter(r => (!query?.status || r.status === query.status) && (!query?.kind || r.kind === query.kind));
      return mockPage(rows, query, r => `${r.reqNo} ${r.type} ${r.reason}`);
    }
    return apiList<LeaveRecord>(ENDPOINTS.HR_LEAVE_REQUESTS, query, { signal, map: leave });
  },

  async decideLeave(id: string, action: 'approve' | 'reject', remarks?: string): Promise<void> {
    if (!USE_MOCK) {
      await apiPost(ENDPOINTS.hrLeaveDecision(id, action), { remarks });
    }
  },

  /* ---------- Recruitment ---------- */
  async manpowerRequests(query?: ListQuery, signal?: AbortSignal): Promise<Page<ManpowerRequest>> {
    if (USE_MOCK) {
      return mockPage(SAMPLE_MANPOWER, query, r => `${r.reqNo} ${r.designation} ${r.branch}`);
    }
    return apiList<ManpowerRequest>(ENDPOINTS.HR_MANPOWER, query, { signal });
  },

  async createManpowerRequest(body: Pick<ManpowerRequest, 'designation' | 'branch' | 'department' | 'positions' | 'budgetMin' | 'budgetMax'>) {
    if (USE_MOCK) {
      return undefined;
    }
    return apiPost<ManpowerRequest>(ENDPOINTS.HR_MANPOWER, body);
  },

  /** admin only */
  async decideManpower(id: string, action: 'approve' | 'reject', remarks?: string): Promise<void> {
    if (!USE_MOCK) {
      await apiPost(ENDPOINTS.hrManpowerDecision(id, action), { remarks });
    }
  },

  async vacancies(query?: ListQuery, signal?: AbortSignal): Promise<Page<Vacancy>> {
    if (USE_MOCK) {
      return mockPage(SAMPLE_VACANCIES, query, v => `${v.title} ${v.branch}`);
    }
    return apiList<Vacancy>(ENDPOINTS.HR_VACANCIES, query, { signal, map: v => showDates(v, ['posted']) });
  },

  async candidates(query?: ListQuery, signal?: AbortSignal): Promise<Page<Candidate>> {
    if (USE_MOCK) {
      const rows = SAMPLE_CANDIDATES.filter(c => !query?.stage || c.stage === query.stage);
      return mockPage(rows, query, c => `${c.name} ${c.role} ${c.mobile}`);
    }
    return apiList<Candidate>(ENDPOINTS.HR_CANDIDATES, query, { signal });
  },

  async setCandidateStage(id: string, stage: CandidateStage): Promise<void> {
    if (!USE_MOCK) {
      await apiPut(ENDPOINTS.hrCandidate(id), { stage });
    }
  },

  /* ---------- Payroll ---------- */
  /** monthIndex = position in PAYROLL_MONTHS; the API takes YYYY-MM */
  async payroll(monthIndex: number, query?: ListQuery, signal?: AbortSignal): Promise<Page<PayrollLine>> {
    if (USE_MOCK) {
      return mockPage(getPayrollLines(SAMPLE_EMPLOYEES, monthIndex), { perPage: 100, ...query }, l => l.employee.name);
    }
    const m = new Date(`1 ${PAYROLL_MONTHS[monthIndex]}`);
    const month = `${m.getFullYear()}-${`${m.getMonth() + 1}`.padStart(2, '0')}`;
    return apiList<PayrollLine>(ENDPOINTS.HR_PAYROLL, { ...query, month }, { signal });
  },

  /** admin only */
  async processPayroll(month: string): Promise<void> {
    if (!USE_MOCK) {
      await apiPost(ENDPOINTS.HR_PAYROLL_PROCESS, { month });
    }
  },

  /* ---------- Appraisals & bonus ---------- */
  async appraisals(query?: ListQuery, signal?: AbortSignal): Promise<Page<AppraisalRecord>> {
    if (USE_MOCK) {
      return mockPage(SAMPLE_APPRAISALS, query, a => `${a.cycle} ${a.employeeId}`);
    }
    return apiList<AppraisalRecord>(ENDPOINTS.HR_APPRAISALS, query, { signal, map: a => showDates(a, ['effective']) });
  },

  async bonuses(query?: ListQuery, signal?: AbortSignal): Promise<Page<BonusRecord>> {
    if (USE_MOCK) {
      return mockPage(SAMPLE_BONUSES, query, b => `${b.type} ${b.reason} ${b.employeeId}`);
    }
    return apiList<BonusRecord>(ENDPOINTS.HR_BONUSES, query, { signal });
  },

  /** approve = admin only, release = admin + hr */
  async appraisalAction(id: string, action: 'approve' | 'release'): Promise<void> {
    if (!USE_MOCK) {
      await apiPost(ENDPOINTS.hrAppraisalAction(id, action));
    }
  },

  async approveBonus(id: string): Promise<void> {
    if (!USE_MOCK) {
      await apiPost(ENDPOINTS.hrBonusApprove(id));
    }
  },
};
