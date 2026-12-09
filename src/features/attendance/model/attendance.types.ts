import type { Coordinates, LocationErrorType, PlaceInfo } from '../../../core/location';

/** What happened */
export type AttendanceEventType =
  | 'login' // logged in to the app
  | 'check_in' // pressed "Mark attendance"
  | 'check_out' // pressed "Check out"
  | 'logout' // logged out by the user
  | 'auto_logout'; // logged out because they left the allowed range

/** One row in the history (saved on the device) */
export interface AttendanceEvent {
  id: string;
  type: AttendanceEventType;
  /** Time in ms (Date.now()) */
  at: number;
  /** null when the location couldn't be read (e.g. permission off at login) */
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  /** Reading came from a fake GPS app (only possible for login / logout rows) */
  mocked?: boolean;
  /** Filled a moment later by the address lookup */
  place: PlaceInfo | null;
}

/** Live "am I still in range?" info (not saved) */
export interface GeofenceState {
  lastFix: Coordinates | null;
  lastFixAt: number | null;
  /** Meters from where attendance was marked */
  distance: number | null;
  /** Set while the user is out of range: auto logout happens at this time */
  outOfRangeDeadline: number | null;
  /** Latest reading came from fake GPS (counts as out of range) */
  mockDetected: boolean;
  /** Problem with live tracking (GPS off, permission removed...) */
  watchError: LocationErrorType | null;
}

export interface AttendanceState {
  loaded: boolean;
  /** Today's open attendance (the check-in), null = not marked */
  active: AttendanceEvent | null;
  /** Newest first */
  history: AttendanceEvent[];
  geofence: GeofenceState;
  /** Work location from attendance/today (lat/lng). Distance is measured from here. null = API sent none */
  reference: { latitude: number; longitude: number } | null;
  /** allowed_radius_m from attendance/today (null until loaded) */
  radiusM: number | null;
  /** worked_minutes from attendance/today */
  workedMinutes: number;
  /** check_out time from attendance/today (ms), null = not checked out */
  checkOutAt: number | null;
}
