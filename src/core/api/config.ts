export const API_CONFIG = {
  BASE_URL: __DEV__
    ? 'https://crm.renewhairandskincare.com/api/employee/'
    : 'https://crm.renewhairandskincare.com/api/employee/',
  TIMEOUT: 15000,
} as const;

type Id = number | string;

/**
 * ALL API END POINTS (one place).
 * Paths are relative to API_CONFIG.BASE_URL. Full request / response
 * examples for every one of them: docs/API_SPEC.md
 *
 * Use:  Api.get(Endpoints.PROFILE)   Api.post(Endpoints.approvalApprove(5))
 */
export class Endpoints {
  /* ---------- Auth ---------- */
  static readonly LOGIN = 'auth/login'; //            POST
  static readonly LOGOUT = 'auth/logout'; //              POST

  /* ---------- Profile ---------- */
  static readonly PROFILE = 'profile'; //        GET  | PUT (update editable fields)

  /* ---------- Branch manager dashboard ---------- */
  static readonly DASHBOARD = 'branch-manager/dashboard'; //   GET  (today's numbers = grid cards)
  static sectionRecords = (key: string) => `branch-manager/sections/${key}`; // GET

  /* ---------- Notifications ---------- */
  static readonly NOTIFICATIONS = 'notifications'; //            GET
  static readonly NOTIFICATIONS_READ_ALL = 'notifications/read-all'; // POST
  static notificationRead = (id: Id) => `notifications/${id}/read`; //  POST

  /* ---------- Approvals (leave, bills, products) ---------- */
  static readonly APPROVALS = 'approvals'; //                    GET  ?type=&status=
  static approvalApprove = (id: Id) => `approvals/${id}/approve`; //  POST
  static approvalReject = (id: Id) => `approvals/${id}/reject`; //    POST

  /* ---------- Attendance ---------- */
  static readonly ATTENDANCE_TODAY = 'attendance/today'; //          GET
  static readonly ATTENDANCE_CHECK_IN = 'attendance/check-in'; //    POST
  static readonly ATTENDANCE_CHECK_OUT = 'attendance/check-out'; //  POST
  static readonly ATTENDANCE_HISTORY = 'attendance/history'; //      GET  ?page=&per_page=
}

/** Old name, still works everywhere it is already imported */
export const ENDPOINTS = Endpoints;
