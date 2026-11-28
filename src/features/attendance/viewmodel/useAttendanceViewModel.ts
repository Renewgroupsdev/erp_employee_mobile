import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppAlert } from '../../../shared/alert';

import { ATTENDANCE_CONFIG } from '../../../core/constants/appConstants';
import {
  Coordinates,
  distanceInMeters,
  LocationErrorType,
  LocationService,
  PlaceInfo,
  reverseGeocode,
  toLocationError,
  useCurrentLocation,
} from '../../../core/location';
import {
  DeviceSecurity,
  SECURITY_ISSUES,
  useVpnStatus,
} from '../../../core/security/deviceSecurity';
import { AttendanceService } from '../service/attendanceService';
import { AttendanceStore, useAttendanceState } from '../service/attendanceStore';
import { groupByDay, isToday } from '../model/attendance.utils';

/** How many history events the main Attendance screen shows */
const RECENT_HISTORY_COUNT = 5;

/** Text + button for each location problem */
export const LOCATION_PROBLEMS: Record<
  LocationErrorType,
  { title: string; message: string; action: string }
> = {
  denied: {
    title: 'Location permission needed',
    message: 'Allow location access so we can mark your attendance at your work location.',
    action: 'Allow location',
  },
  blocked: {
    title: 'Location access is off',
    message: 'Location permission is turned off for this app. Turn it on in Settings.',
    action: 'Open Settings',
  },
  unavailable: {
    title: 'Location (GPS) is turned off',
    message: 'Turn on location services on your phone to find where you are.',
    action: 'Turn on location',
  },
  timeout: {
    title: 'Couldn’t find your location',
    message: 'It took too long. Move near a window or to an open area and try again.',
    action: 'Try again',
  },
  unknown: {
    title: 'Couldn’t find your location',
    message: 'Something went wrong while reading your location. Try again.',
    action: 'Try again',
  },
};

/** Current time, updated every `intervalMs` */
const useNow = (intervalMs: number) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
};

/** Ask before marking with a weak GPS signal */
const confirmWeakSignal = (accuracy: number) =>
  new Promise<boolean>(resolve => {
    AppAlert.show(
      'Weak GPS signal',
      `Your location is accurate to about ${Math.round(accuracy)} m. For best results move near a window, then try again.`,
      [
        { text: 'Try again', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Mark anyway', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });

/**
 * Attendance screen logic.
 *  - Asks location permission + reads GPS when the screen opens
 *  - Looks up the address (place, city...)
 *  - "Mark attendance" saves time + location; the range monitor then starts
 *  - Login / attendance / logout history
 */
export const useAttendanceViewModel = () => {
  const { loaded, active, history, geofence } = useAttendanceState();
  const location = useCurrentLocation({ maxAgeMs: 30 * 1000 });
  const { load: loadLocation, error: locationError } = location;
  const now = useNow(1000);
  const security = useVpnStatus();
  const { check: checkVpn } = security;

  const [place, setPlace] = useState<PlaceInfo | null>(null);
  const [placeLoading, setPlaceLoading] = useState(false);
  const placeCoordsRef = useRef<Coordinates | null>(null);
  const [marking, setMarking] = useState(false);

  useEffect(() => {
    AttendanceStore.load();
  }, []);

  // Address for the latest reading
  const { coords } = location;
  useEffect(() => {
    if (!coords) {
      return;
    }
    let cancelled = false;
    setPlaceLoading(true);
    reverseGeocode(coords.latitude, coords.longitude)
      .then(result => {
        if (!cancelled) {
          setPlace(result);
          placeCoordsRef.current = coords;
        }
      })
      .finally(() => {
        if (!cancelled) {
          setPlaceLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [coords]);

  /* ---------------- Actions ---------------- */

  const refresh = useCallback(() => {
    loadLocation().catch(() => undefined); // shown through location.error
  }, [loadLocation]);

  /** Button on the "location problem" card */
  const fixLocation = useCallback(() => {
    const type = locationError?.type;
    if (type === 'blocked') {
      LocationService.openSettings();
    } else if (type === 'unavailable') {
      LocationService.openLocationSettings();
    } else {
      refresh(); // denied -> asks again, timeout -> reads again
    }
  }, [locationError, refresh]);

  const markAttendance = useCallback(async () => {
    if (marking || active) {
      return;
    }
    setMarking(true);
    try {
      // Always a fresh reading + fresh VPN check at the moment of marking
      const [fresh, vpnNow] = await Promise.all([loadLocation(), checkVpn()]);

      const blocked = DeviceSecurity.getIssues(fresh.mocked, vpnNow);
      if (blocked.length > 0) {
        AppAlert.show(
          'Attendance not marked',
          `${blocked.map(issue => `• ${SECURITY_ISSUES[issue].title}`).join('\n')}\n\nTurn it off and try again.`,
        );
        return;
      }

      if (fresh.accuracy > ATTENDANCE_CONFIG.MAX_ACCEPTED_ACCURACY_M) {
        const proceed = await confirmWeakSignal(fresh.accuracy);
        if (!proceed) {
          return;
        }
      }

      // Reuse the address we already have if it's for (almost) the same spot
      const known = placeCoordsRef.current;
      const reusePlace = known && distanceInMeters(known, fresh) < 25 ? place : null;

      await AttendanceService.markAttendance(fresh, reusePlace);
    } catch (error) {
      const problem = LOCATION_PROBLEMS[toLocationError(error).type];
      AppAlert.show(problem.title, problem.message);
    } finally {
      setMarking(false);
    }
  }, [marking, active, loadLocation, checkVpn, place]);

  /** "I turned it off · Try again" on the security card */
  const recheckSecurity = useCallback(() => {
    checkVpn();
    refresh(); // new GPS reading -> new `mocked` value
  }, [checkVpn, refresh]);

  /* ---------------- Derived values ---------------- */

  const radius = ATTENDANCE_CONFIG.ALLOWED_RADIUS_M;
  const distance = active ? geofence.distance : null;
  const inRange = distance === null ? null : distance <= radius;

  // While attendance is active, the live tracker has the newest position
  const currentCoords: Coordinates | null =
    (active && geofence.lastFix) || location.coords || null;

  const lastLogin = useMemo(() => history.find(e => e.type === 'login') ?? null, [history]);
  const todayCount = useMemo(() => history.filter(e => isToday(e.at)).length, [history]);
  // Only the latest few on the main screen; the rest is on the History screen
  const groups = useMemo(() => groupByDay(history.slice(0, RECENT_HISTORY_COUNT)), [history]);
  const hasMoreHistory = history.length > RECENT_HISTORY_COUNT;

  // Fake GPS / VPN (only matters before marking; after marking the monitor handles it)
  const securityIssues = useMemo(
    () =>
      security.checking
        ? []
        : DeviceSecurity.getIssues(currentCoords?.mocked, security.vpn ?? null),
    [security.checking, security.vpn, currentCoords],
  );

  const problem = location.status === 'error' && location.error
    ? LOCATION_PROBLEMS[location.error.type]
    : null;

  return {
    // time
    now,

    // location
    locationStatus: location.status,
    problem,
    currentCoords,
    place,
    placeLoading,

    // attendance
    loaded,
    active,
    marking,
    workedMs: active ? now - active.at : 0,
    distance,
    inRange,
    radius,
    weakSignal:
      Boolean(currentCoords) &&
      (currentCoords as Coordinates).accuracy > ATTENDANCE_CONFIG.MAX_ACCEPTED_ACCURACY_M,

    // security
    securityChecking: security.checking,
    securityIssues,
    recheckSecurity,

    // history
    lastLogin,
    todayCount,
    groups,
    hasMoreHistory,

    // actions
    refresh,
    fixLocation,
    markAttendance,
  };
};

export type AttendanceViewModel = ReturnType<typeof useAttendanceViewModel>;
