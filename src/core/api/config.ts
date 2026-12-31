export const API_CONFIG = {
  BASE_URL: __DEV__
    ? 'https://crm.renewhairandskincare.com/api/employee/'
    : 'https://crm.renewhairandskincare.com/api/employee/',
  TIMEOUT: 15000,
} as const;

/**
 * ALL API END POINTS (one place).
 * Paths are relative to API_CONFIG.BASE_URL.
 *
 * Use:  Api.get(Endpoints.PROFILE)
 */
export class Endpoints {
  /* ---------- Auth ---------- */
  static readonly LOGIN = 'auth/login'; //            POST
  static readonly BOOTSTRAP = 'auth/bootstrap'; //        GET (user, permissions, menu, nav of the token's role)
  static readonly LOGOUT = 'auth/logout'; //              POST
  static readonly REFRESH = 'auth/refresh'; //            POST

  /* ---------- Profile ---------- */
  static readonly PROFILE = 'profile'; //        GET  | PUT (update editable fields)

  /* ---------- Own KYC + bank details (contract: docs/EMPLOYEE_ONBOARDING_API.md) ---------- */
  static readonly ONBOARDING = 'profile/onboarding'; //                    GET
  static onboardingStep = (step: string) => `profile/onboarding/steps/${step}`; // PUT (kyc | statutory)
  static readonly ONBOARDING_DOCUMENTS = 'profile/onboarding/documents'; // POST (multipart)
  static onboardingDocument = (id: string) => `profile/onboarding/documents/${id}`; // DELETE

  /* ---------- Leads ---------- */
  static readonly LEADS = 'leads'; //                   GET (list) | POST (create)
  static readonly LEAD_OPTIONS = 'leads/options'; //    GET (dropdown lists)
  static lead = (id: string | number) => `leads/${id}`; // PUT (update) | DELETE

  /* ---------- Follow-ups ---------- */
  static readonly FOLLOW_UPS = 'follow-ups'; //          GET (list)
  static followUp = (id: string | number) => `follow-ups/${id}`; // GET (details + notes)

  /* ---------- Attendance ---------- */
  static readonly ATTENDANCE_TODAY = 'attendance/today'; //          GET
  static readonly ATTENDANCE_CHECK_IN = 'attendance/check-in'; //    POST
  static readonly ATTENDANCE_CHECK_OUT = 'attendance/check-out'; //  POST
  static readonly ATTENDANCE_HISTORY = 'attendance/history'; //      GET  ?page=&per_page=

  /* ---------- Other endpoints (contract: docs/API_COMPLETE_GUIDE.md) ---------- */
  static readonly DASHBOARD = 'dashboard'; //                     GET (role based numbers)
  static readonly NOTIFICATIONS = 'notifications'; //             GET
  static notificationRead = (id: string | number) => `notifications/${id}/read`; // PATCH
  static readonly NOTIFICATIONS_READ_ALL = 'notifications/read-all'; // POST

  static readonly APPROVALS = 'approvals'; //                     GET ?type=&status=
  static approvalApprove = (id: string | number) => `approvals/${id}/approve`; // POST
  static approvalReject = (id: string | number) => `approvals/${id}/reject`; //   POST

  /* ---------- Chat (contract: docs/CHAT_API.md) ---------- */
  static readonly CHAT_HOME = 'chat/home'; //                     GET
  static chatMembers = (branchId: string) => `chat/branches/${branchId}/members`; //    GET
  static chatTaggable = (branchId: string) => `chat/branches/${branchId}/taggable`; //  GET
  static chatMemberPin = (personId: string) => `chat/members/${personId}/pin`; //       PUT
  /** kind: branch | person | all (id = all) */
  static chatMessages = (kind: string, id: string) => `chat/threads/${kind}/${id}/messages`; // GET ?before=&limit= | POST
  static chatMessage = (kind: string, id: string, messageId: string) => `chat/threads/${kind}/${id}/messages/${messageId}`; // PATCH | DELETE
  static chatMessagePin = (kind: string, id: string, messageId: string) => `chat/threads/${kind}/${id}/messages/${messageId}/pin`; // PUT

  static readonly LEAD_FORM = 'leads/form'; //                    GET ?id=
  static readonly APPOINTMENT_FORM = 'appointments/form'; //      GET ?id= (lookups + saved values)
  static readonly APPOINTMENT_LOOKUP = 'appointments/lookup'; //  GET ?phone= (returning visitor)
  static readonly APPOINTMENT_AVAILABILITY = 'appointments/availability'; // GET ?date=&kind=&location_id=
  /** Consultation of one appointment: GET (all steps) */
  static consultation = (id: string | number) => `appointments/${id}/consultation`;
  /** PUT one step: profile | clinical | treatment | payment */
  static consultationStep = (id: string | number, step: string) => `appointments/${id}/consultation/${step}`;
  static consultationDiscount = (id: string | number) => `appointments/${id}/consultation/discount-request`; // POST
  static consultationFiles = (id: string | number) => `appointments/${id}/consultation/files`; // POST (multipart)
  static consultationFile = (id: string | number, fileId: string | number) => `appointments/${id}/consultation/files/${fileId}`; // DELETE
  static consultationTerms = (id: string | number) => `appointments/${id}/consultation/terms`; // GET (status)
  static consultationTermsAction = (id: string | number, action: 'resend' | 'accept-in-person') =>
    `appointments/${id}/consultation/terms/${action}`; // POST
  static readonly PRODUCTS = 'inventory/products'; //            GET (list) | POST (create)
  static readonly PRODUCT_FORM = 'inventory/products/form'; //   GET ?id= (lookups + saved values)
  static product = (id: string | number) => `inventory/products/${id}`; // PUT | DELETE
  static productImage = (id: string | number) => `inventory/products/${id}/image`; // POST (multipart)
  static readonly VENDORS = 'inventory/vendors'; //              GET (list) | POST (create)
  static readonly VENDOR_FORM = 'inventory/vendors/form'; //     GET ?id= (lookups + saved values)
  static vendor = (id: string | number) => `inventory/vendors/${id}`; // PUT | DELETE
  static readonly PURCHASE_TABS = 'inventory/purchase/tabs'; //  GET (the five tabs)
  static readonly PURCHASE_REQUEST_FORM = 'inventory/purchase/requests/form'; // GET (lookups + starting values)
  static purchase = (tab: string) => `inventory/purchase/${tab}`; // GET ?view=&search=&<filters>
  static purchaseDetail = (tab: string, id: string) => `inventory/purchase/${tab}/${id}`; // GET (view one record)
  static purchaseRequestApproval = (id: string) => `inventory/purchase/requests/${id}/approval`; // GET (products, vendor quotes, stock)
  static purchaseRequestProforma = (id: string) => `inventory/purchase/requests/${id}/proforma`; // POST multipart { item_id, file } -> { url }
  static purchaseAction = (tab: string, id: string, key: string) => `inventory/purchase/${tab}/${id}/${key}`; // POST { reason? } (approve, reject, cancel ...)
  static purchaseOrderInwardForm = (id: string) => `inventory/purchase/orders/${id}/inward-form`; // GET
  static purchaseOrderInward = (id: string) => `inventory/purchase/orders/${id}/inward`; // POST
  static readonly STOCK_TRANSFER_FORM = 'inventory/purchase/transfers/form'; // GET (stores, products, batches)
  static readonly STOCK_TRANSFERS = 'inventory/purchase/transfers'; // POST
  static readonly TREATMENTS = 'treatments'; //                  GET (list) | POST (create)
  static readonly TREATMENT_FORM = 'treatments/form'; //        GET ?id= (form lookups + saved values)
  static treatment = (id: string | number) => `treatments/${id}`; // GET | PUT | DELETE
  static readonly HR_MANPOWER_FORM = 'hr/manpower-requests/form'; // GET ?id=
  static readonly HR_APPRAISAL_FORM = 'hr/appraisals/form'; //    GET ?id=
  static readonly HR_BONUS_FORM = 'hr/bonuses/form'; //           GET ?id=
  static readonly LEAD_STATS = 'leads/stats'; //                  GET
  static readonly FOLLOW_UP_STATS = 'follow-ups/stats'; //        GET
  static followUpNotes = (id: string | number) => `follow-ups/${id}/notes`; // POST

  static readonly CALLS = 'calls'; //                             GET
  static readonly CALLS_SUMMARY = 'calls/summary'; //             GET
  /** Contract: docs/CALL_OUTCOME_API.md */
  static readonly CALL_OUTCOMES = 'calls/outcomes'; //            GET (answers to choose from) | POST (save the answer)
  static readonly CALL_RECORDINGS = 'calls/recordings'; //        POST (multipart: recording of an answered call)
  static callRecording = (id: string | number) => `calls/${id}/recording`; // GET

  static readonly APPOINTMENTS = 'appointments'; //               GET | POST
  static appointment = (id: string | number) => `appointments/${id}`; // GET | PUT | DELETE (cancel)

  static readonly CUSTOMERS = 'customers'; //                     GET
  static customer = (id: string | number) => `customers/${id}`; // GET
  static customerTreatments = (id: string | number) => `customers/${id}/treatments`; // POST

  static readonly FRANCHISES = 'franchises'; //                   GET
  static franchise = (id: string | number) => `franchises/${id}`; // GET | DELETE
  static readonly BRANCHES = 'branches'; //                       GET
  static branch = (id: string | number) => `branches/${id}`; // GET | DELETE

  static readonly HR_EMPLOYEE_FORM = 'hr/employees/form'; //      GET ?id= (lookups + saved values)
  static readonly HR_SALARY_PREVIEW = 'hr/employees/salary-preview'; // POST
  static hrEmployeeStep = (id: string | number, step: string) => `hr/employees/${id}/steps/${step}`; // PUT
  static hrEmployeePhoto = (id: string | number) => `hr/employees/${id}/photo`; // POST (multipart)
  static readonly HR_EMPLOYEES = 'hr/employees'; //               GET
  static hrEmployee = (id: string | number) => `hr/employees/${id}`; // GET
  static hrEmployeePart = (id: string | number, part: 'profile' | 'attendance' | 'payslips' | 'leaves' | 'appraisals' | 'tasks') =>
    `hr/employees/${id}/${part}`; // GET
  static readonly HR_ATTENDANCE = 'hr/attendance'; //             GET ?date=
  static readonly HR_LEAVE_REQUESTS = 'hr/leave-requests'; //     GET
  static hrLeaveDecision = (id: string | number, action: 'approve' | 'reject') => `hr/leave-requests/${id}/${action}`; // POST
  static readonly HR_MANPOWER = 'hr/manpower-requests'; //        GET | POST
  static hrManpowerDecision = (id: string | number, action: 'approve' | 'reject') => `hr/manpower-requests/${id}/${action}`; // POST
  static readonly HR_VACANCIES = 'hr/vacancies'; //               GET
  static readonly HR_CANDIDATES = 'hr/candidates'; //             GET
  static hrCandidate = (id: string | number) => `hr/candidates/${id}`; // PUT (stage)
  static readonly HR_PAYROLL = 'hr/payroll'; //                   GET ?month=
  static readonly HR_PAYROLL_PROCESS = 'hr/payroll/process'; //   POST
  static readonly HR_APPRAISALS = 'hr/appraisals'; //             GET | POST
  static hrAppraisalAction = (id: string | number, action: 'approve' | 'release') => `hr/appraisals/${id}/${action}`; // POST
  static readonly HR_TASKS = 'hr/tasks'; //                       GET ?month= | POST
  static hrTask = (id: string | number) => `hr/tasks/${id}`; // PUT { status }
  static readonly HR_TASK_FORM = 'hr/tasks/form'; //              GET
  static readonly HR_BONUSES = 'hr/bonuses'; //                   GET | POST
  static hrBonusApprove = (id: string | number) => `hr/bonuses/${id}/approve`; // POST
}

/** Old name, still works everywhere it is already imported */
export const ENDPOINTS = Endpoints;
