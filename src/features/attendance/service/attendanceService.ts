import { ATTENDANCE_CONFIG } from '../../../core/constants/appConstants';
import {
  Coordinates,
  distanceInMeters,
  LocationService,
  PlaceInfo,
  reverseGeocode,
} from '../../../core/location';
import { AttendanceEvent } from '../model/attendance.types';
import { createEvent } from '../model/attendance.utils';
import { AttendanceStore } from './attendanceStore';

/** Looks up the address in the background and adds it to the row */
const resolvePlace = (event: AttendanceEvent) => {
  if (event.place || event.latitude === null || event.longitude === null) {
    return;
  }
  reverseGeocode(event.latitude, event.longitude).then(place => {
    if (place) {
      AttendanceStore.updatePlace(event.id, place);
    }
  });
};

/**
 * Attendance actions.
 * (Doesn't import AuthService, so AuthService can call recordLogout safely.)
 */
export const AttendanceService = {
  /** "Mark attendance": saves time + location. place = address if already known. */
  async markAttendance(coords: Coordinates, place: PlaceInfo | null) {
    // Last line of defence: never save a fake GPS reading
    if (ATTENDANCE_CONFIG.BLOCK_MOCK_LOCATION && coords.mocked) {
      throw new Error('mock_location');
    }
    const event = createEvent('check_in', coords, place);
    await AttendanceStore.addEvent(event);
    AttendanceStore.setGeofence({
      lastFix: coords,
      lastFixAt: Date.now(),
      distance: 0,
      outOfRangeDeadline: null,
      mockDetected: false,
      watchError: null,
    });
    resolvePlace(event);
    return event;
  },

  /** Called right after a successful login. Never throws, never blocks the login. */
  async recordLogin(coords?: Coordinates | null) {
    let position = coords ?? null;
    if (!position) {
      try {
        position = await LocationService.getCurrentPosition();
      } catch {
        position = null; // saved without location
      }
    }
    const event = createEvent('login', position);
    await AttendanceStore.addEvent(event);
    resolvePlace(event);
  },

  /** Called by AuthService.logout */
  async recordLogout(type: 'logout' | 'auto_logout') {
    const event = await AttendanceStore.endSession(type);
    resolvePlace(event);
  },

  /**
   * New GPS reading while attendance is active -> inside / outside the allowed range.
   * Outside starts the countdown (once). Back inside cancels it.
   */
  evaluateFix(fix: Coordinates) {
    const { active, geofence } = AttendanceStore.get();
    if (!active || active.latitude === null || active.longitude === null) {
      return;
    }

    const distance = distanceInMeters(
      { latitude: active.latitude, longitude: active.longitude },
      fix,
    );
    const base = {
      lastFix: fix,
      lastFixAt: Date.now(),
      distance,
      watchError: null,
      mockDetected: false,
    };

    // Fake GPS switched on after marking: treat as out of range (countdown starts)
    if (ATTENDANCE_CONFIG.BLOCK_MOCK_LOCATION && fix.mocked) {
      AttendanceStore.setGeofence({
        ...base,
        mockDetected: true,
        outOfRangeDeadline:
          geofence.outOfRangeDeadline ?? Date.now() + ATTENDANCE_CONFIG.OUT_OF_RANGE_GRACE_MS,
      });
      return;
    }

    // Weak signal: show it, but don't judge in/out with it
    if (fix.accuracy > ATTENDANCE_CONFIG.MAX_ACCEPTED_ACCURACY_M) {
      AttendanceStore.setGeofence(base);
      return;
    }

    const outside = distance > ATTENDANCE_CONFIG.ALLOWED_RADIUS_M;
    AttendanceStore.setGeofence({
      ...base,
      outOfRangeDeadline: outside
        ? geofence.outOfRangeDeadline ?? Date.now() + ATTENDANCE_CONFIG.OUT_OF_RANGE_GRACE_MS
        : null,
    });
  },

  /** One fresh reading now (the "Recheck location" button) */
  async recheck() {
    const fix = await LocationService.getCurrentPosition();
    AttendanceService.evaluateFix(fix);
    return fix;
  },
};
