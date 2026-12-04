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
  static readonly LOGOUT = 'auth/logout'; //              POST

  /* ---------- Profile ---------- */
  static readonly PROFILE = 'profile'; //        GET  | PUT (update editable fields)

  /* ---------- Leads (PROPOSED paths, used when USE_MOCK = false in leadsService.ts) ---------- */
  static readonly LEADS = 'leads'; //                   GET (list) | POST (create)
  static readonly LEAD_OPTIONS = 'leads/options'; //    GET (dropdown lists)
  static lead = (id: string | number) => `leads/${id}`; // PUT (update) | DELETE

  /* ---------- Follow-ups (PROPOSED path, used when USE_MOCK = false in followUpsService.ts) ---------- */
  static readonly FOLLOW_UPS = 'follow-ups'; //          GET (list)
  static followUp = (id: string | number) => `follow-ups/${id}`; // GET (details + notes)

  /* ---------- Attendance ---------- */
  static readonly ATTENDANCE_TODAY = 'attendance/today'; //          GET
  static readonly ATTENDANCE_CHECK_IN = 'attendance/check-in'; //    POST
  static readonly ATTENDANCE_CHECK_OUT = 'attendance/check-out'; //  POST
  static readonly ATTENDANCE_HISTORY = 'attendance/history'; //      GET  ?page=&per_page=
}

/** Old name, still works everywhere it is already imported */
export const ENDPOINTS = Endpoints;
