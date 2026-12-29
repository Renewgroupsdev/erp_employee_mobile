import { useEffect, useState } from 'react';

const MINUTE = 60000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export interface DeadlineText {
  /** "2 days 5 h left", "Time is over" */
  left: string;
  /** "31 Dec, 6:00 PM" */
  until: string;
  /** Less than one day, or over */
  urgent: boolean;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** null = no deadline, or not a date */
export const deadlineText = (iso?: string, now = Date.now()): DeadlineText | null => {
  const end = iso ? new Date(iso) : null;
  if (!end || Number.isNaN(end.getTime())) {
    return null;
  }
  const h = end.getHours();
  const until = `${end.getDate()} ${MONTHS[end.getMonth()]}, ${h % 12 || 12}:${String(end.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  const ms = end.getTime() - now;
  if (ms <= 0) {
    return { left: 'Time is over', until, urgent: true };
  }
  const days = Math.floor(ms / DAY);
  const hours = Math.floor((ms % DAY) / HOUR);
  const minutes = Math.max(1, Math.floor((ms % HOUR) / MINUTE));
  const left = days ? `${days} ${days === 1 ? 'day' : 'days'}${hours ? ` ${hours} h` : ''}` : hours ? `${hours} h ${Math.floor((ms % HOUR) / MINUTE)} min` : `${minutes} min`;
  return { left: `${left} left`, until, urgent: ms < DAY };
};

/** Counts down on the screen */
export const useDeadline = (iso?: string): DeadlineText | null => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!iso) {
      return;
    }
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 20000);
    return () => clearInterval(t);
  }, [iso]);
  return deadlineText(iso, now);
};
