import { apiGet, apiList, apiPost, apiPut, ENDPOINTS, isoToDisplay, ListQuery, Page, showDates } from '../../../core/api';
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
  LeaveRecord,
  LeaveRequest,
  LeaveBalance as LeaveBalanceRow,
  FormSchema,
  ManpowerRequest,
  PayrollLine,
  Payslip,
  Vacancy,
} from '../model/hr';
import { TaskStatus, TeamTask } from '../model/tasks';

/** One row of the leave balance card */
export type LeaveBalance = LeaveBalanceRow;

/**
 * HR DATA LAYER (roles: admin + hr; the team attendance list is also read by the manager's dashboard).
 * Contract: docs/API_COMPLETE_GUIDE.md -> "HR - ...".
 * ISO dates from the server are shown as "07 Dec 2026".
 */
const emp = (e: Employee) => showDates(e, ['joined']);
const leave = (l: LeaveRecord) => showDates(l, ['from', 'to']);
const att = (a: AttendanceRecord) => showDates(a, ['date']);

/** Today as "07 Dec 2026" (same look as the other dates on the HR screens) */
const todayDisplay = () => {
  const d = new Date();
  return isoToDisplay(`${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`);
};

export const HrService = {
  todayDisplay,

  /* ---------- Employees ---------- */
  async employees(query?: ListQuery, signal?: AbortSignal): Promise<Page<Employee>> {
    return apiList<Employee>(ENDPOINTS.HR_EMPLOYEES, query, { signal, map: emp });
  },

  async employee(id: string, signal?: AbortSignal): Promise<Employee | undefined> {
    return apiGet<Employee>(ENDPOINTS.hrEmployee(id), { signal, map: emp });
  },

  async profile(id: string, signal?: AbortSignal): Promise<EmployeeProfile> {
    const r = await apiGet<Partial<EmployeeProfile> & { statutory?: Record<string, unknown> }>(
      ENDPOINTS.hrEmployeePart(id, 'profile'),
      { signal },
    );
    // Server may omit whole sections: leave them undefined so the screen hides them.
    const s = (v: unknown) => (v == null ? '' : String(v));
    const t: Record<string, unknown> = r?.statutory ?? {};
    return {
      gender: s(r?.gender),
      dob: s(r?.dob),
      bloodGroup: s(r?.bloodGroup),
      secondaryMobile: s(r?.secondaryMobile),
      email: s(r?.email),
      emergency: s(r?.emergency),
      address: s(r?.address),
      employmentType: s(r?.employmentType),
      reportingTo: s(r?.reportingTo),
      referral: r?.referral
        ? {
            source: s(r.referral.source),
            referredBy: s(r.referral.referredBy),
            referrerMobile: s(r.referral.referrerMobile),
          }
        : undefined,
      statutory: r?.statutory
        ? {
        pan: s(t.pan),
        aadhaar: s(t.aadhaar),
        uan: s(t.uan),
        bank: s(t.bank ?? t.bankName),
        accountNo: s(t.accountNo),
        ifsc: s(t.ifsc),
      }
        : undefined,
      kyc: Array.isArray(r?.kyc) ? r.kyc : undefined,
    };
  },

  async employeeAttendance(id: string, query?: ListQuery, signal?: AbortSignal): Promise<Page<AttendanceRecord>> {
    return apiList<AttendanceRecord>(ENDPOINTS.hrEmployeePart(id, 'attendance'), query, { signal, map: att });
  },

  async payslips(id: string, signal?: AbortSignal, year?: number): Promise<Page<Payslip>> {
    return apiList<Payslip>(ENDPOINTS.hrEmployeePart(id, 'payslips'), year ? { year } : undefined, { signal });
  },

  async employeeLeaves(id: string, signal?: AbortSignal): Promise<{ items: LeaveRequest[]; balances: LeaveBalance[] }> {
    return apiGet<{ items: LeaveRequest[]; balances: LeaveBalance[] }>(ENDPOINTS.hrEmployeePart(id, 'leaves'), { signal });
  },

  async employeeAppraisals(id: string, signal?: AbortSignal): Promise<{ items: Appraisal[]; bonuses: Bonus[] }> {
    return apiGet<{ items: Appraisal[]; bonuses: Bonus[] }>(ENDPOINTS.hrEmployeePart(id, 'appraisals'), { signal });
  },

  async employeeTasks(id: string, signal?: AbortSignal): Promise<Page<EmployeeTask>> {
    return apiList<EmployeeTask>(ENDPOINTS.hrEmployeePart(id, 'tasks'), undefined, { signal });
  },

  /* ---------- Tasks & tracking ---------- */
  /** month = "YYYY-MM", leave out for all months */
  async tasks(month?: string, signal?: AbortSignal): Promise<Page<TeamTask>> {
    return apiList<TeamTask>(ENDPOINTS.HR_TASKS, { month, perPage: 100 }, { signal });
  },

  async taskForm(signal?: AbortSignal): Promise<FormSchema> {
    return apiGet<FormSchema>(ENDPOINTS.HR_TASK_FORM, { signal });
  },

  async createTask(body: Record<string, unknown>): Promise<void> {
    await apiPost(ENDPOINTS.HR_TASKS, body);
  },

  async setTaskStatus(id: string, status: TaskStatus): Promise<void> {
    await apiPut(ENDPOINTS.hrTask(id), { status });
  },

  /* ---------- Team attendance (dayOffset 0 = today, 1 = yesterday ...) ---------- */
  async teamAttendance(dayOffset: number, query?: ListQuery, signal?: AbortSignal): Promise<Page<DayAttendance>> {
    const d = new Date();
    d.setDate(d.getDate() - dayOffset);
    const date = `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
    return apiList<DayAttendance>(ENDPOINTS.HR_ATTENDANCE, { ...query, date }, { signal });
  },

  /* ---------- Leave & permission ---------- */
  async leaveRequests(query?: ListQuery, signal?: AbortSignal): Promise<Page<LeaveRecord>> {
    return apiList<LeaveRecord>(ENDPOINTS.HR_LEAVE_REQUESTS, query, { signal, map: leave });
  },

  async decideLeave(id: string, action: 'approve' | 'reject', remarks?: string): Promise<void> {
    await apiPost(ENDPOINTS.hrLeaveDecision(id, action), { remarks });
  },

  /* ---------- Recruitment ---------- */
  async manpowerRequests(query?: ListQuery, signal?: AbortSignal): Promise<Page<ManpowerRequest>> {
    return apiList<ManpowerRequest>(ENDPOINTS.HR_MANPOWER, query, { signal });
  },

  /** GET hr/manpower-requests/form: the fields of the create form */
  async manpowerForm(signal?: AbortSignal): Promise<FormSchema> {
    return apiGet<FormSchema>(ENDPOINTS.HR_MANPOWER_FORM, { signal });
  },

  async createManpowerRequest(body: Record<string, unknown>): Promise<ManpowerRequest> {
    return apiPost<ManpowerRequest>(ENDPOINTS.HR_MANPOWER, body);
  },

  /** admin only */
  async decideManpower(id: string, action: 'approve' | 'reject', remarks?: string): Promise<void> {
    await apiPost(ENDPOINTS.hrManpowerDecision(id, action), { remarks });
  },

  async vacancies(query?: ListQuery, signal?: AbortSignal): Promise<Page<Vacancy>> {
    return apiList<Vacancy>(ENDPOINTS.HR_VACANCIES, query, { signal, map: v => showDates(v, ['posted']) });
  },

  async candidates(query?: ListQuery, signal?: AbortSignal): Promise<Page<Candidate>> {
    return apiList<Candidate>(ENDPOINTS.HR_CANDIDATES, query, { signal });
  },

  async setCandidateStage(id: string, stage: CandidateStage): Promise<void> {
    await apiPut(ENDPOINTS.hrCandidate(id), { stage });
  },

  /* ---------- Payroll ---------- */
  /** month = "YYYY-MM" */
  async payroll(month: string, query?: ListQuery, signal?: AbortSignal): Promise<Page<PayrollLine>> {
    return apiList<PayrollLine>(ENDPOINTS.HR_PAYROLL, { ...query, month }, { signal });
  },

  /** admin only. month = "YYYY-MM" */
  async processPayroll(month: string): Promise<void> {
    await apiPost(ENDPOINTS.HR_PAYROLL_PROCESS, { month });
  },

  /* ---------- Appraisals & bonus ---------- */
  async appraisals(query?: ListQuery, signal?: AbortSignal): Promise<Page<AppraisalRecord>> {
    return apiList<AppraisalRecord>(ENDPOINTS.HR_APPRAISALS, query, { signal, map: a => showDates(a, ['effective']) });
  },

  async bonuses(query?: ListQuery, signal?: AbortSignal): Promise<Page<BonusRecord>> {
    return apiList<BonusRecord>(ENDPOINTS.HR_BONUSES, query, { signal });
  },

  async appraisalForm(signal?: AbortSignal): Promise<FormSchema> {
    return apiGet<FormSchema>(ENDPOINTS.HR_APPRAISAL_FORM, { signal });
  },

  async bonusForm(signal?: AbortSignal): Promise<FormSchema> {
    return apiGet<FormSchema>(ENDPOINTS.HR_BONUS_FORM, { signal });
  },

  async createAppraisal(body: Record<string, unknown>): Promise<AppraisalRecord> {
    return apiPost<AppraisalRecord>(ENDPOINTS.HR_APPRAISALS, body);
  },

  async createBonus(body: Record<string, unknown>): Promise<BonusRecord> {
    return apiPost<BonusRecord>(ENDPOINTS.HR_BONUSES, body);
  },

  /** approve = admin only, release = admin + hr */
  async appraisalAction(id: string, action: 'approve' | 'release'): Promise<void> {
    await apiPost(ENDPOINTS.hrAppraisalAction(id, action));
  },

  async approveBonus(id: string): Promise<void> {
    await apiPost(ENDPOINTS.hrBonusApprove(id));
  },
};
