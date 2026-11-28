import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { ATTENDANCE_CONFIG } from '../../../core/constants/appConstants';
import type { PlaceInfo } from '../../../core/location';
import {
  AttendanceEvent,
  AttendanceEventType,
  AttendanceState,
  GeofenceState,
} from '../model/attendance.types';
import { createEvent } from '../model/attendance.utils';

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
};

type Listener = () => void;
const listeners = new Set<Listener>();
let loading: Promise<void> | null = null;

const persist = () => {
  AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ active: state.active, history: state.history }),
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
        let history: AttendanceEvent[] = [];
        try {
          const raw = await AsyncStorage.getItem(STORAGE_KEY);
          if (raw) {
            const saved = JSON.parse(raw);
            active = saved?.active ?? null;
            history = Array.isArray(saved?.history) ? saved.history : [];
          }
        } catch (error) {
          if (__DEV__) {
            console.log('[attendance] load error:', error);
          }
        }
        update({ loaded: true, active, history }, false);
      })();
    }
    return loading;
  },

  /** Adds a history row. A check-in also becomes the active attendance. */
  async addEvent(event: AttendanceEvent) {
    await AttendanceStore.load();
    update({
      history: [event, ...state.history].slice(0, ATTENDANCE_CONFIG.HISTORY_LIMIT),
      active: event.type === 'check_in' ? event : state.active,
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

  /**
   * Logout: closes today's attendance and adds a logout row
   * (at the last known position). Returns the new row.
   */
  async endSession(type: Extract<AttendanceEventType, 'logout' | 'auto_logout'>) {
    await AttendanceStore.load();
    const { active, geofence } = state;
    const coords =
      geofence.lastFix ??
      (active && active.latitude !== null && active.longitude !== null
        ? { latitude: active.latitude, longitude: active.longitude, accuracy: active.accuracy ?? 0 }
        : null);

    const event = createEvent(type, coords, geofence.lastFix ? null : active?.place ?? null);
    update({
      history: [event, ...state.history].slice(0, ATTENDANCE_CONFIG.HISTORY_LIMIT),
      active: null,
      geofence: EMPTY_GEOFENCE,
    });
    return event;
  },
};

/** React hook: re-renders when attendance data changes */
export const useAttendanceState = () =>
  useSyncExternalStore(AttendanceStore.subscribe, AttendanceStore.get);
