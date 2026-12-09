import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { AppAlert } from '../../../shared/alert';

import { ApiError } from '../../../core/api';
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
import { SelfieError, takeSelfie } from '../service/selfie';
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

/**
 * Attendance screen logic.
 *  - Asks location permission + reads GPS when the screen opens
 *  - Looks up the address (place, city...)
 *  - "Mark attendance" saves time + location; the range monitor then starts
 *  - Login / attendance / logout history
 */
export const useAttendanceViewModel = () => {
  const { loaded, active, history, geofence, radiusM, workedMinutes, checkOutAt, reference } = useAttendanceState();
  const location = useCurrentLocation({ maxAgeMs: 30 * 1000 });
  const { load: loadLocation, error: locationError } = location;
  const now = useNow(1000);
  const security = useVpnStatus();
  const { check: checkVpn } = security;

  const [place, setPlace] = useState<PlaceInfo | null>(null);
  const [placeLoading, setPlaceLoading] = useState(false);
  const placeCoordsRef = useRef<Coordinates | null>(null);
  const [marking, setMarking] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);

  // Live GPS reading kept warm while the screen is open (so "Mark attendance" is instant)
  const [liveFix, setLiveFix] = useState<Coordinates | null>(null);
  const liveRef = useRef<{ fix: Coordinates; at: number } | null>(null);
  // GPS wait: after GPS_WAIT_MS without a good reading the spinner stops and a Retry button shows
  const [gpsTimedOut, setGpsTimedOut] = useState(false);
  const [gpsTry, setGpsTry] = useState(0);

  useEffect(() => {
    AttendanceStore.load();
  }, []);

  // GET attendance/today + attendance/history every time the tab is shown
  useFocusEffect(
    useCallback(() => {
      const ctrl = new AbortController();
      AttendanceStore.load().then(() => AttendanceService.refreshFromServer(ctrl.signal));
      return () => ctrl.abort();
    }, []),
  );

  // Keep GPS warm: while this tab is shown and attendance is not marked, follow the position.
  // Keeps the best (most accurate) recent reading, so marking does not wait for a new GPS fix.
  const hasCoords = location.coords !== null;
  useFocusEffect(
    useCallback(() => {
      if (active || !hasCoords) {
        return undefined;
      }
      return LocationService.watch(
        fix => {
          const prev = liveRef.current;
          // keep the more accurate reading, unless the saved one is older than 15 s
          if (prev && fix.accuracy > prev.fix.accuracy && Date.now() - prev.at < 15000) {
            return;
          }
          liveRef.current = { fix, at: Date.now() };
          setLiveFix(fix);
          AttendanceStore.setGeofence({ lastFix: fix, lastFixAt: Date.now() });
        },
        () => undefined,
        { distanceFilter: 0, interval: 1000 },
      );
    }, [active, hasCoords]),
  );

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
    liveRef.current = null;
    setLiveFix(null);
    setGpsTimedOut(false);
    setGpsTry(n => n + 1); // restarts the GPS wait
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

  // Allowed distance: allowed_radius_m from attendance/today (app default until it loads)
  const radius = radiusM ?? ATTENDANCE_CONFIG.ALLOWED_RADIUS_M;
  // BEFORE marking: is the phone inside the allowed range of the work location from attendance/today?
  const currentForArea: Coordinates | null = liveFix ?? location.coords ?? null;
  const areaDistance =
    !active && reference && currentForArea ? distanceInMeters(reference, currentForArea) : null;
  const outsideArea = areaDistance !== null && areaDistance > radius;

  const markAttendance = useCallback(async () => {
    if (marking || active) {
      return;
    }
    if (outsideArea) {
      AppAlert.show('You are outside the work area', `Move within ${radius} m of your work location to mark attendance.`);
      return;
    }
    setMarking(true);
    try {
      // Always a fresh reading + fresh VPN check at the moment of marking
      // Live reading (kept warm above) if it is recent and accurate enough: no new GPS wait.
      const live = liveRef.current;
      const liveGood =
        live !== null &&
        Date.now() - live.at < 10000 &&
        live.fix.accuracy <= ATTENDANCE_CONFIG.MAX_ACCEPTED_ACCURACY_M;
      // VPN: the screen already re-checks every few seconds, so use that result
      const [fresh, vpnNow] = await Promise.all([
        liveGood && live ? Promise.resolve(live.fix) : loadLocation(),
        security.vpn !== undefined ? Promise.resolve(security.vpn) : checkVpn(),
      ]);

      const blocked = DeviceSecurity.getIssues(fresh.mocked, vpnNow);
      if (blocked.length > 0) {
        AppAlert.show(
          'Attendance not marked',
          `${blocked.map(issue => `• ${SECURITY_ISSUES[issue].title}`).join('\n')}\n\nTurn it off and try again.`,
        );
        return;
      }

      // The server only accepts a reading within MAX_ACCEPTED_ACCURACY_M: wait for a good one
      const fix = await AttendanceService.getAccurateFix(fresh);
      if (fix.accuracy > ATTENDANCE_CONFIG.MAX_ACCEPTED_ACCURACY_M) {
        AppAlert.show(
          'GPS signal too weak',
          'Your location is accurate to about ' +
            Math.round(fix.accuracy) +
            ' m, but attendance needs ' +
            ATTENDANCE_CONFIG.MAX_ACCEPTED_ACCURACY_M +
            ' m or better. Move to an open area (near a window or outside) and try again.',
        );
        return;
      }

      // Everything is fine: now take the profile photo (front camera), then mark attendance
      const photo = await takeSelfie();
      if (!photo) {
        return; // camera closed without a photo: nothing is marked
      }

      // Reuse the address we already have if it's for (almost) the same spot
      const known = placeCoordsRef.current;
      const reusePlace = known && distanceInMeters(known, fix) < 25 ? place : null;

      await AttendanceService.markAttendance(fix, reusePlace, photo);
    } catch (error) {
      if (error instanceof SelfieError) {
        AppAlert.show('Photo needed', error.message);
      } else if (error instanceof ApiError) {
        // Server said no (outside branch range, fake GPS, no permission...)
        AppAlert.show('Attendance not marked', error.message);
      } else {
        const problem = LOCATION_PROBLEMS[toLocationError(error).type];
        AppAlert.show(problem.title, problem.message);
      }
    } finally {
      setMarking(false);
    }
  }, [marking, active, outsideArea, radius, loadLocation, checkVpn, security.vpn, place]);

  /** "Check out": POST attendance/check-out, closes today's attendance */
  const checkOut = useCallback(async () => {
    if (checkingOut || !active) {
      return;
    }
    setCheckingOut(true);
    try {
      let fresh: Coordinates | null = null;
      try {
        fresh = await loadLocation();
      } catch {
        fresh = geofence.lastFix; // still check out without a new reading
      }
      // Profile photo first, then check out (auto logout never asks for a photo)
      const photo = await takeSelfie();
      if (!photo) {
        return; // camera closed without a photo: stay checked in
      }
      await AttendanceService.checkOut(fresh, photo);
    } catch (error) {
      AppAlert.show(
        error instanceof SelfieError ? 'Photo needed' : 'Check out failed',
        error instanceof Error ? error.message : 'Try again.',
      );
    } finally {
      setCheckingOut(false);
    }
  }, [checkingOut, active, loadLocation, geofence.lastFix]);

  /** "I turned it off · Try again" on the security card */
  const recheckSecurity = useCallback(() => {
    checkVpn();
    refresh(); // new GPS reading -> new `mocked` value
  }, [checkVpn, refresh]);

  /* ---------------- Derived values ---------------- */

  const distance = active ? geofence.distance : null;
  const inRange = distance === null ? null : distance <= radius;


  // While attendance is active, the live tracker has the newest position
  const currentCoords: Coordinates | null =
    (active && geofence.lastFix) || liveFix || location.coords || null;

  const gpsReady =
    currentCoords !== null && currentCoords.accuracy <= ATTENDANCE_CONFIG.MAX_ACCEPTED_ACCURACY_M;

  // Stop "Getting accurate GPS…" after 20 s so the user is never stuck on a spinner
  useEffect(() => {
    setGpsTimedOut(false);
    if (active || gpsReady) {
      return undefined;
    }
    const timer = setTimeout(() => setGpsTimedOut(true), 20 * 1000);
    return () => clearTimeout(timer);
  }, [active, gpsReady, gpsTry]);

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
    checkingOut,
    checkOutAt,
    workedMinutes,
    outsideArea,
    areaDistance,
    // GPS accuracy: the server needs this many meters or better
    maxAccuracy: ATTENDANCE_CONFIG.MAX_ACCEPTED_ACCURACY_M,
    gpsReady,
    gpsTimedOut,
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
    checkOut,
  };
};

export type AttendanceViewModel = ReturnType<typeof useAttendanceViewModel>;
