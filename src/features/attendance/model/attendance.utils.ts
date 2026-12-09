import type { Coordinates, PlaceInfo } from '../../../core/location';
import { AttendanceEvent, AttendanceEventType } from './attendance.types';

export const createEvent = (
  type: AttendanceEventType,
  coords: Coordinates | null,
  place: PlaceInfo | null = null,
): AttendanceEvent => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  type,
  at: Date.now(),
  latitude: coords?.latitude ?? null,
  longitude: coords?.longitude ?? null,
  accuracy: coords?.accuracy ?? null,
  mocked: coords?.mocked === true,
  place,
});

export const EVENT_LABELS: Record<AttendanceEventType, string> = {
  login: 'Logged in',
  check_in: 'Attendance marked',
  check_out: 'Checked out',
  logout: 'Logged out',
  auto_logout: 'Auto logged out · left work area',
};

/* ---------------- Dates & times ---------------- */

const pad = (n: number) => String(n).padStart(2, '0');

/** 09:05 AM */
export const formatTime = (ms: number, withSeconds = false): string => {
  const d = new Date(ms);
  const h = d.getHours() % 12 || 12;
  const ampm = d.getHours() < 12 ? 'AM' : 'PM';
  return `${pad(h)}:${pad(d.getMinutes())}${withSeconds ? `:${pad(d.getSeconds())}` : ''} ${ampm}`;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Wednesday, 25 Nov 2026 */
export const formatLongDate = (ms: number): string => {
  const d = new Date(ms);
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const startOfDay = (ms: number) => {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const isToday = (ms: number) => startOfDay(ms) === startOfDay(Date.now());

/** Today / Yesterday / 23 Nov 2026 */
export const formatDayLabel = (ms: number): string => {
  const diffDays = Math.round((startOfDay(Date.now()) - startOfDay(ms)) / 86400000);
  if (diffDays === 0) {
    return 'Today';
  }
  if (diffDays === 1) {
    return 'Yesterday';
  }
  const d = new Date(ms);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

/** 3h 05m / 12m / 45s */
export const formatDuration = (ms: number): string => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (h > 0) {
    return `${h}h ${pad(m)}m`;
  }
  if (m > 0) {
    return `${m}m`;
  }
  return `${total}s`;
};

/** 01:59 */
export const formatCountdown = (ms: number): string => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
};

/** Groups newest-first events by day: [{ title: 'Today', data: [...] }, ...] */
export const groupByDay = (events: AttendanceEvent[]) => {
  const groups: { key: number; title: string; data: AttendanceEvent[] }[] = [];
  for (const event of events) {
    const key = startOfDay(event.at);
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.data.push(event);
    } else {
      groups.push({ key, title: formatDayLabel(event.at), data: [event] });
    }
  }
  return groups;
};
