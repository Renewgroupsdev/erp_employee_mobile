import { Api, apiGet, apiList, apiPost, ENDPOINTS, ListQuery, rolePath } from '../../../core/api';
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
import { AttendanceStore, getAllowedRadius } from './attendanceStore';
import { Selfie } from './selfie';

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

/** Body of attendance/check-in and attendance/check-out */
const toBody = (c: Partial<Coordinates> | null) => ({
  latitude: c?.latitude ?? null,
  longitude: c?.longitude ?? null,
  accuracy: c?.accuracy ?? null,
  mocked: c?.mocked ?? false,
});

/**
 * check-in / manual check-out with the selfie: multipart/form-data
 * (latitude, longitude, accuracy, mocked + the photo in the "photo" field).
 * Booleans go as 1 / 0 so every backend accepts them.
 */
const sendWithPhoto = (path: string, c: Partial<Coordinates> | null, photo: Selfie) => {
  const form = new FormData();
  const body = toBody(c);
  if (body.latitude !== null) {
    form.append('latitude', String(body.latitude));
  }
  if (body.longitude !== null) {
    form.append('longitude', String(body.longitude));
  }
  if (body.accuracy !== null) {
    form.append('accuracy', String(body.accuracy));
  }
  form.append('mocked', body.mocked ? '1' : '0');
  form.append('photo', { uri: photo.uri, name: photo.name, type: photo.type } as unknown as Blob);
  return Api.upload(rolePath(path), form);
};

/** One event as the server sends it (keys already camelCase) */
interface ApiEvent {
  id: string | number;
  type: AttendanceEvent['type'];
  at: string;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  mocked?: boolean;
  place?: { name?: string; address?: string } | null;
}

const fromApi = (e: ApiEvent): AttendanceEvent => ({
  id: String(e.id),
  type: e.type,
  at: Date.parse(e.at) || Date.now(),
  latitude: e.latitude ?? null,
  longitude: e.longitude ?? null,
  accuracy: e.accuracy ?? null,
  mocked: e.mocked === true,
  place: e.place ? { name: e.place.name, fullAddress: e.place.address } : null,
});

/** attendance/today answer (keys already camelCase). check_in / check_out can be a time string or an object. */
interface ApiToday {
  marked?: boolean;
  checkIn?: string | number | (Partial<ApiEvent> & { time?: string }) | null;
  checkOut?: string | number | (Partial<ApiEvent> & { time?: string }) | null;
  workedMinutes?: number;
  allowedRadiusM?: number;
  id?: string | number | null;
  type?: string | null;
  at?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  place?: { name?: string; address?: string; latitude?: number | null; longitude?: number | null } | null;
  branch?: { latitude?: number | null; longitude?: number | null } | null;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Work location sent by attendance/today: place or branch lat/lng, else the top level lat/lng */
const referenceOf = (t: ApiToday | null) => {
  const list = [t?.place, t?.branch, t];
  for (const c of list) {
    if (c && isNum(c.latitude) && isNum(c.longitude)) {
      return { latitude: c.latitude, longitude: c.longitude };
    }
  }
  return undefined;
};

const toMs = (v: unknown): number | null => {
  if (typeof v === 'number') {
    return v > 1e12 ? v : v * 1000;
  }
  if (typeof v === 'string' && v) {
    const ms = Date.parse(v);
    return Number.isNaN(ms) ? null : ms;
  }
  if (v && typeof v === 'object') {
    const o = v as { at?: string; time?: string };
    return toMs(o.at ?? o.time);
  }
  return null;
};

const isSameDay = (ms: number) => new Date(ms).toDateString() === new Date().toDateString();

/**
 * Today's check-in and check-out time. checkInMs null = not marked today.
 * A check-out older than the check-in belongs to an earlier session (checked out, logged in and checked in again): ignored.
 */
const readToday = (today: ApiToday | null) => {
  const inMs = toMs(today?.checkIn) ?? toMs(today?.at);
  const outMs = toMs(today?.checkOut);
  const checkInMs = today?.marked === true && inMs !== null && isSameDay(inMs) ? inMs : null;
  return { checkInMs, checkOutMs: outMs !== null && checkInMs !== null && outMs < checkInMs ? null : outMs };
};

/**
 * Attendance actions.
 * (Doesn't import AuthService, so AuthService can call checkOutForLogout safely.)
 */
export const AttendanceService = {
  /**
   * The server refuses check-in when accuracy is worse than MAX_ACCEPTED_ACCURACY_M (422).
   * Listens to GPS for up to timeoutMs and returns the first reading that is good enough,
   * otherwise the best reading seen (the caller checks its accuracy).
   */
  getAccurateFix(start: Coordinates, timeoutMs = 20000): Promise<Coordinates> {
    const max = ATTENDANCE_CONFIG.MAX_ACCEPTED_ACCURACY_M;
    if (start.accuracy <= max) {
      return Promise.resolve(start);
    }
    return new Promise<Coordinates>(resolve => {
      let best = start;
      let done = false;
      let stop: () => void = () => undefined;
      const finish = () => {
        if (done) {
          return;
        }
        done = true;
        clearTimeout(timer);
        stop();
        resolve(best);
      };
      const timer = setTimeout(finish, timeoutMs);
      stop = LocationService.watch(
        fix => {
          if (fix.accuracy < best.accuracy) {
            best = fix;
          }
          if (best.accuracy <= max) {
            finish();
          }
        },
        () => finish(),
        { distanceFilter: 0, interval: 1000 },
      );
    });
  },

  /** "Mark attendance": saves time + location. place = address if already known. */
  async markAttendance(coords: Coordinates, place: PlaceInfo | null, photo: Selfie) {
    // Last line of defence: never save a fake GPS reading
    if (ATTENDANCE_CONFIG.BLOCK_MOCK_LOCATION && coords.mocked) {
      throw new Error('mock_location');
    }
    // POST attendance/check-in first: the server may refuse (fake GPS, outside branch range)
    await sendWithPhoto(ENDPOINTS.ATTENDANCE_CHECK_IN, coords, photo);
    const event = createEvent('check_in', coords, place);
    await AttendanceStore.setActive(event);
    AttendanceStore.setGeofence({
      lastFix: coords,
      lastFixAt: Date.now(),
      distance: 0,
      outOfRangeDeadline: null,
      mockDetected: false,
      watchError: null,
    });
    resolvePlace(event);
    AttendanceService.fetchHistory().catch(() => undefined); // server rows are the truth
    return event;
  },

  /** "Check out": POST attendance/check-out, then closes today's attendance (stays logged in) */
  async checkOut(coords: Coordinates | null, photo: Selfie) {
    await sendWithPhoto(ENDPOINTS.ATTENDANCE_CHECK_OUT, coords, photo);
    const event = createEvent('check_out', coords);
    await AttendanceStore.closeActive();
    AttendanceService.fetchHistory().catch(() => undefined);
    return event;
  },

  /**
   * GET attendance/today?latitude=&longitude=&accuracy=
   * Sends the phone's current position so the server can judge the range.
   * Answer: { marked, check_in, check_out, worked_minutes, allowed_radius_m, place, ... }
   */
  async fetchToday(signal?: AbortSignal): Promise<AttendanceEvent | null> {
    // Current position (last known reading first, then a fresh one). Missing GPS = no coordinates sent.
    let fix: Coordinates | null = AttendanceStore.get().geofence.lastFix;
    if (!fix || Date.now() - (AttendanceStore.get().geofence.lastFixAt ?? 0) > 60 * 1000) {
      try {
        // Never hold the screen more than 3 s for GPS: send the call without coordinates instead
        const fresh = await Promise.race([
          LocationService.getCurrentPosition(),
          new Promise<null>(resolve => setTimeout(() => resolve(null), 3000)),
        ]);
        fix = fresh ?? fix;
      } catch {
        fix = fix ?? null;
      }
    }
    const params: ListQuery = {};
    if (fix) {
      params.latitude = fix.latitude;
      params.longitude = fix.longitude;
      params.accuracy = fix.accuracy;
      params.mocked = fix.mocked === true;
    }

    let raw: ApiToday | null = null;
    try {
      raw = await apiGet<ApiToday | null>(ENDPOINTS.ATTENDANCE_TODAY, { signal, params });
    } catch (e) {
      if ((e as { status?: number })?.status === 404) {
        raw = null; // nothing marked today
      } else {
        throw e;
      }
    }

    const today = raw && typeof raw === 'object' ? raw : null;
    const inObj = today && typeof today.checkIn === 'object' && today.checkIn ? today.checkIn : null;
    const { checkInMs, checkOutMs } = readToday(today);

    let event: AttendanceEvent | null = null;
    if (checkInMs !== null) {
      const prev = AttendanceStore.get().active;
      const lat = inObj?.latitude ?? today?.latitude ?? prev?.latitude ?? null;
      const lng = inObj?.longitude ?? today?.longitude ?? prev?.longitude ?? null;
      const place = today?.place ? { name: today.place.name, fullAddress: today.place.address } : prev?.place ?? null;
      event = {
        id: String(today?.id ?? inObj?.id ?? prev?.id ?? 'today'),
        type: 'check_in',
        at: checkInMs,
        latitude: lat,
        longitude: lng,
        accuracy: inObj?.accuracy ?? today?.accuracy ?? prev?.accuracy ?? null,
        mocked: false,
        place,
      };
    }

    // Marked and not yet checked out = open attendance. Checked out = closed.
    await AttendanceStore.syncFromServer({
      active: event && checkOutMs === null ? event : null,
      reference: referenceOf(today),
      radiusM: typeof today?.allowedRadiusM === 'number' ? today.allowedRadiusM : null,
      workedMinutes: typeof today?.workedMinutes === 'number' ? today.workedMinutes : 0,
      checkOutAt: checkOutMs,
    });
    return event;
  },

  /** GET attendance/history (page, perPage, from, to, type...). Page 1 also refreshes the store. */
  async fetchHistory(
    query?: ListQuery,
    signal?: AbortSignal,
  ): Promise<{ events: AttendanceEvent[]; hasMore: boolean }> {
    const page = await apiList<ApiEvent>(ENDPOINTS.ATTENDANCE_HISTORY, { page: 1, perPage: 50, ...query }, { signal });
    const events = (page.items ?? []).map(fromApi);
    if ((query?.page ?? 1) === 1 && !query?.type && !query?.from && !query?.to) {
      await AttendanceStore.syncFromServer({ history: events });
    }
    return { events, hasMore: page.pagination?.hasMore === true };
  },

  /** Today + history together (used when the Attendance screen or History screen opens). Never throws. */
  async refreshFromServer(signal?: AbortSignal) {
    await Promise.all([
      AttendanceService.fetchToday(signal).catch(() => undefined),
      AttendanceService.fetchHistory(undefined, signal).catch(() => undefined),
    ]);
  },

  /** Login rows come from the server only; nothing is stored on the device. */
  async recordLogin(_coords?: Coordinates | null) {
    return undefined;
  },

  /**
   * Called by AuthService.logout BEFORE auth/logout (the token must still be valid).
   * Attendance open: POST attendance/check-out without a photo, and wait for the answer. Not open: nothing is sent,
   * so an earlier check-out time is never overwritten. Throws when the server did not accept the check-out.
   */
  async checkOutForLogout() {
    await AttendanceStore.load();
    // Not open on this phone: the Attendance tab may not have been opened since login, so ask the server
    const open = AttendanceStore.get().active !== null || (await AttendanceService.isOpenOnServer());
    if (open) {
      await apiPost(ENDPOINTS.ATTENDANCE_CHECK_OUT, toBody(AttendanceStore.lastPosition()));
      await AttendanceStore.closeActive();
    }
  },

  /** Checked in today and not checked out yet? False when the server can't be asked. */
  async isOpenOnServer(): Promise<boolean> {
    try {
      const { checkInMs, checkOutMs } = readToday(await apiGet<ApiToday | null>(ENDPOINTS.ATTENDANCE_TODAY));
      return checkInMs !== null && checkOutMs === null;
    } catch {
      return false;
    }
  },

  /**
   * New GPS reading while attendance is active -> inside / outside the allowed range.
   * Outside starts the countdown (once). Back inside cancels it.
   */
  evaluateFix(fix: Coordinates) {
    const { active, geofence, reference } = AttendanceStore.get();
    if (!active) {
      return;
    }
    // Anchor = work location from attendance/today, else the spot where attendance was marked
    const anchor =
      reference ??
      (active.latitude !== null && active.longitude !== null
        ? { latitude: active.latitude, longitude: active.longitude }
        : null);
    if (!anchor) {
      return;
    }

    const distance = distanceInMeters(anchor, fix);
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

    const outside = distance > getAllowedRadius();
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
