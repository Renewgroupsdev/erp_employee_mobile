/**
 * Extra device info sent with every login request.
 * latitude / longitude are added at login time from the real GPS location.
 */
export const LOGIN_DEVICE_INFO = {
  device_name: 'mobile',
  device_type : 'android',
  /** Debug build: test. Release build: live. */
  server: __DEV__ ? 'test' : 'live',
} as const;

/**
 * Location-based attendance rules.
 * Change the numbers here: every screen and the range monitor read from this.
 */
export const ATTENDANCE_CONFIG = {
  /** User must stay within this distance (meters) of the spot where attendance was marked */
  ALLOWED_RADIUS_M: 10,

  /** Time the user gets to come back in range before automatic logout */
  OUT_OF_RANGE_GRACE_MS: 2 * 60 * 1000, // 2 minutes

  /**
   * GPS fixes less accurate than this (meters) are not used to judge in/out of range,
   * so a weak indoor signal can't log someone out by mistake.
   */
  MAX_ACCEPTED_ACCURACY_M: 30,

  /** Live tracking: new reading after moving this many meters / at least this often */
  WATCH_DISTANCE_FILTER_M: 2,
  WATCH_INTERVAL_MS: 10 * 1000,

  /** How many attendance / login records to keep on the device */
  HISTORY_LIMIT: 60,

  /* ---------- Security: only real phone GPS can mark attendance ---------- */

  /** Fake GPS / mock location apps -> "Mark attendance" is hidden */
  BLOCK_MOCK_LOCATION: !__DEV__, // debug run = off (fake GPS allowed), release build = on
  /** VPN turned on -> "Mark attendance" is hidden */
  BLOCK_VPN: !__DEV__, // debug run = off (VPN allowed), release build = on
  /**
   * The VPN check couldn't run (e.g. native module missing in the build)
   * -> treat as unsafe and block. Strict mode.
   */
  BLOCK_IF_SECURITY_CHECK_FAILS: !__DEV__,
  /** Re-check VPN this often while the Attendance screen is open */
  SECURITY_RECHECK_MS: 10 * 1000,

  /** Address lookup (lat/lng -> place, city). Free OpenStreetMap service. */
  REVERSE_GEOCODE_URL: 'https://nominatim.openstreetmap.org/reverse',
  GEOCODE_USER_AGENT: 'EmployeeApp/1.0',
  GEOCODE_TIMEOUT_MS: 8000,
} as const;
