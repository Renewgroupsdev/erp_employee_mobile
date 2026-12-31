import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { ATTENDANCE_CONFIG } from '../../../core/constants/appConstants';
import type { Coordinates, PlaceInfo } from '../../../core/location';
import {
  AttendanceEvent,
  AttendanceState,
  GeofenceState,
} from '../model/attendance.types';

const STORAGE_KEY = '@attendance/state';

const EMPTY_GEOFENCE: GeofenceState = {
  lastFix: null,
  lastFixAt: null,
  distance: null,
  outOfRangeDeadline: null,
  mockDetected: false,
  watchError: null,
};

let state: AttendanceState = {
  loaded: false,
  active: null,
  history: [],
  geofence: EMPTY_GEOFENCE,
  reference: null,
  radiusM: null,
  workedMinutes: 0,
  checkOutAt: null,
};

type Listener = () => void;
const listeners = new Set<Listener>();
let loading: Promise<void> | null = null;

const persist = () => {
  AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ active: state.active }),
  ).catch(error => {
    if (__DEV__) {
      console.log('[attendance] save error:', error);
    }
  });
};

/** save = false for live data that shouldn't be written to storage */
const update = (patch: Partial<AttendanceState>, save = true) => {
  state = { ...state, ...patch };
  listeners.forEach(listener => listener());
  if (save) {
    persist();
  }
};

/**
 * Global attendance data: today's check-in, history, live range status.
 * Used by the Attendance screen, the range monitor and logout.
 */
export const AttendanceStore = {
  get: (): AttendanceState => state,

  subscribe: (listener: Listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /** Reads saved data once. Safe to call many times. */
  load(): Promise<void> {
    if (state.loaded) {
      return Promise.resolve();
    }
    if (!loading) {
      loading = (async () => {
        let active: AttendanceEvent | null = null;
        try {
          const raw = await AsyncStorage.getItem(STORAGE_KEY);
          if (raw) {
            const saved = JSON.parse(raw);
            active = saved?.active ?? null;
          }
        } catch (error) {
          if (__DEV__) {
            console.log('[attendance] load error:', error);
          }
        }
        update({ loaded: true, active }, false);
      })();
    }
    return loading;
  },

  /** A check-in becomes the active attendance (history rows come only from the server). */
  async setActive(event: AttendanceEvent) {
    await AttendanceStore.load();
    update({ active: event });
  },

  /**
   * Server is the truth (attendance/today + attendance/history).
   * `active` undefined = leave as is, null = not checked in. `history` = latest server page (memory only).
   */
  async syncFromServer(patch: {
    active?: AttendanceEvent | null;
    history?: AttendanceEvent[];
    reference?: AttendanceState['reference'];
    radiusM?: number | null;
    workedMinutes?: number;
    checkOutAt?: number | null;
  }) {
    await AttendanceStore.load();
    const next: Partial<AttendanceState> = {};
    if (patch.active !== undefined) {
      next.active = patch.active;
    }
    if (patch.history) {
      next.history = patch.history.slice(0, ATTENDANCE_CONFIG.HISTORY_LIMIT);
    }
    if (patch.reference !== undefined) {
      next.reference = patch.reference;
    }
    if (patch.radiusM !== undefined) {
      next.radiusM = patch.radiusM;
    }
    if (patch.workedMinutes !== undefined) {
      next.workedMinutes = patch.workedMinutes;
    }
    if (patch.checkOutAt !== undefined) {
      next.checkOutAt = patch.checkOutAt;
    }
    update(next, patch.active !== undefined);
  },

  /** Check out: closes today's attendance (user stays logged in) */
  async closeActive() {
    await AttendanceStore.load();
    update({
      active: null,
      geofence: EMPTY_GEOFENCE,
    });
  },

  /** Address arrived for a row */
  updatePlace(id: string, place: PlaceInfo) {
    update({
      history: state.history.map(e => (e.id === id ? { ...e, place } : e)),
      active: state.active?.id === id ? { ...state.active, place } : state.active,
    });
  },

  setGeofence(patch: Partial<GeofenceState>) {
    update({ geofence: { ...state.geofence, ...patch } }, false);
  },

  /** Last known position: the newest GPS reading, else the spot where attendance was marked */
  lastPosition(): Partial<Coordinates> | null {
    const { active, geofence } = state;
    if (geofence.lastFix) {
      return geofence.lastFix;
    }
    return active && active.latitude !== null && active.longitude !== null
      ? { latitude: active.latitude, longitude: active.longitude, accuracy: active.accuracy ?? 0 }
      : null;
  },

  /** Logout: forgets everything of this user, so the next login starts clean */
  async reset() {
    await AttendanceStore.load();
    update({
      active: null,
      history: [],
      geofence: EMPTY_GEOFENCE,
      reference: null,
      radiusM: null,
      workedMinutes: 0,
      checkOutAt: null,
    });
  },
};

/** Allowed distance in meters: the server value (attendance/today) or the app default */
// The app's own constant decides the range, not the server's allowed_radius_m
export const getAllowedRadius = () => ATTENDANCE_CONFIG.ALLOWED_RADIUS_M;

/** React hook: re-renders when attendance data changes */
export const useAttendanceState = () =>
  useSyncExternalStore(AttendanceStore.subscribe, AttendanceStore.get);
