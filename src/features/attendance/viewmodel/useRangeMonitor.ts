import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { AppAlert } from '../../../shared/alert';

import { ATTENDANCE_CONFIG } from '../../../core/constants/appConstants';
import { LocationService, toLocationError } from '../../../core/location';
import { NavigationService } from '../../../navigation/navigationRef';
import { Routes } from '../../../navigation/routes';
import { AuthService } from '../../login/service/authService';
import { AttendanceService } from '../service/attendanceService';
import { AttendanceStore, getAllowedRadius, useAttendanceState } from '../service/attendanceStore';

/**
 * Watches the user's position while attendance is marked.
 *  - Moves more than ALLOWED_RADIUS_M away  -> alert with a 2 minute countdown
 *  - Comes back in range before the end     -> alert closes by itself
 *  - Still away when time runs out          -> automatic logout
 * Mounted once for the whole logged-in app (MainTabNavigator).
 */
export const useRangeMonitor = () => {
  const { active, geofence } = useAttendanceState();
  const [rechecking, setRechecking] = useState(false);
  const loggingOutRef = useRef(false);

  const activeId = active?.id;
  const deadline = geofence.outOfRangeDeadline;

  // Saved attendance (e.g. after app restart)
  useEffect(() => {
    AttendanceStore.load();
  }, []);

  // Live tracking while attendance is active
  useEffect(() => {
    if (!activeId) {
      return;
    }

    const stop = LocationService.watch(
      fix => AttendanceService.evaluateFix(fix),
      error => AttendanceStore.setGeofence({ watchError: error.type }),
      {
        distanceFilter: ATTENDANCE_CONFIG.WATCH_DISTANCE_FILTER_M,
        interval: ATTENDANCE_CONFIG.WATCH_INTERVAL_MS,
      },
    );

    // Back in the app: check right away (tracking may have paused in the background)
    const subscription = AppState.addEventListener('change', appState => {
      if (appState === 'active') {
        AttendanceService.recheck().catch(() => undefined);
      }
    });

    return () => {
      stop();
      subscription.remove();
    };
  }, [activeId]);

  const logout = useCallback(async (reason: 'logout' | 'auto_logout') => {
    if (loggingOutRef.current) {
      return;
    }
    loggingOutRef.current = true;
    const wasMock = AttendanceStore.get().geofence.mockDetected; // read before logout clears it
    try {
      await AuthService.logout({ reason });
    } finally {
      loggingOutRef.current = false;
      NavigationService.reset(Routes.Login);
      if (reason === 'auto_logout') {
        AppAlert.show(
          'You were logged out',
          wasMock
            ? 'Fake GPS stayed on. Turn it off, log in and mark attendance again with your real location.'
            : `You stayed more than ${getAllowedRadius()} m away from your work location. Log in and mark attendance again.`,
        );
      }
    }
  }, []);

  // Countdown finished and still out of range -> automatic logout
  useEffect(() => {
    if (!deadline) {
      return;
    }
    const timer = setTimeout(() => {
      if (AttendanceStore.get().geofence.outOfRangeDeadline) {
        logout('auto_logout');
      }
    }, Math.max(0, deadline - Date.now()));
    return () => clearTimeout(timer);
  }, [deadline, logout]);

  const recheck = useCallback(async () => {
    setRechecking(true);
    try {
      await AttendanceService.recheck();
    } catch (error) {
      AttendanceStore.setGeofence({ watchError: toLocationError(error).type });
    } finally {
      setRechecking(false);
    }
  }, []);

  const logoutNow = useCallback(() => logout('logout'), [logout]);

  return {
    visible: Boolean(active && deadline),
    deadline,
    distance: geofence.distance,
    mockDetected: geofence.mockDetected,
    rechecking,
    recheck,
    logoutNow,
  };
};
