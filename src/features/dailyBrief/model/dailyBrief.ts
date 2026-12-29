import { Tint } from '../../../shared/ui/tint';

/** What a tap on a row opens: a stack screen (with an optional start filter) or a bottom tab */
export interface BriefTarget {
  route?: 'Notifications' | 'AttendanceHistory' | 'Approvals' | 'Leads' | 'FollowUps' | 'Appointments' | 'Customers' | 'HRManagement' | 'CallCenter' | 'Branch' | 'Franchise' | 'Inventory' | 'Treatments' | 'Chat' | 'Onboarding';
  /** FollowUps: today | week | month. Appointments: today. Approvals: leave | bill | product. */
  filter?: string;
  tab?: string;
}

/** A number of the server with a few names. null = not allowed for this user, or it did not load. */
export interface BriefPart {
  count: number;
  names: string[];
}

export interface BriefData {
  approvals: BriefPart | null;
  followUps: BriefPart | null;
  overdue: BriefPart | null;
  appointments: BriefPart | null;
  notifications: number;
  /** true = the user can check in today and has not done it */
  needsCheckIn: boolean;
}

/** One row of the popup */
export interface BriefItem {
  key: string;
  title: string;
  text: string;
  /** Not set: a reminder without a number */
  count?: number;
  tint: Tint;
  /** Key of ICON_REGISTRY (navigation/dynamic/iconRegistry.tsx) */
  icon: string;
  /** ISO date-time: the row counts down to it */
  deadline?: string;
  /** Not set: the row is only information */
  target?: BriefTarget;
}

/** The whole popup. A text that is not set: the app writes its own. */
export interface Brief {
  title?: string;
  subtitle?: string;
  button?: string;
  /** Warning under the title, e.g. "Otherwise your ID will be suspended." */
  message?: string;
  /** true: only a tap on a row leaves the popup */
  locked?: boolean;
  /** true: once per app start. Otherwise every time the dashboard opens. */
  once?: boolean;
  items: BriefItem[];
}

/** "Asha, Ravi +4". Each name once. */
export const namesText = ({ count, names }: BriefPart): string => {
  const shown = [...new Set(names.map(n => n.trim()).filter(Boolean))].slice(0, 2);
  const more = count - shown.length;
  return shown.length ? `${shown.join(', ')}${more > 0 ? ` +${more}` : ''}` : '';
};

/** Only what needs the user today, the most important first. Empty = no popup. */
export const buildBrief = (d: BriefData): BriefItem[] => {
  const items: BriefItem[] = [];
  const add = (part: BriefPart | null, item: Omit<BriefItem, 'count' | 'text'>, fallback: string) => {
    if (part && part.count > 0) {
      items.push({ ...item, count: part.count, text: namesText(part) || fallback });
    }
  };
  add(d.approvals, { key: 'approvals', title: 'Waiting for your approval', tint: 'orange', icon: 'check', target: { route: 'Approvals' } }, 'Tap to approve or reject');
  add(d.followUps, { key: 'followUps', title: 'Follow-ups today', tint: 'blue', icon: 'phone', target: { route: 'FollowUps', filter: 'today' } }, 'Tap to see and call them');
  add(d.overdue, { key: 'overdue', title: 'Overdue leads', tint: 'pink', icon: 'clock', target: { route: 'Leads' } }, 'Follow-up date is over');
  add(d.appointments, { key: 'appointments', title: 'Appointments today', tint: 'purple', icon: 'calendar', target: { route: 'Appointments', filter: 'today' } }, 'Tap to see the list');
  if (d.needsCheckIn) {
    items.push({ key: 'checkIn', title: 'You have not checked in', text: 'Tap to mark your attendance', tint: 'green', icon: 'attendance', target: { tab: 'attendance' } });
  }
  add({ count: d.notifications, names: [] }, { key: 'notifications', title: 'Unread notifications', tint: 'primary', icon: 'bell', target: { route: 'Notifications' } }, 'Tap to read them');
  return items;
};

/** Start params of the target screen. An unknown filter is ignored. */
export const targetParams = ({ route, filter }: BriefTarget): object | undefined => {
  if (route === 'FollowUps' && filter && ['today', 'week', 'month'].includes(filter)) {
    return { date: filter };
  }
  if (route === 'Appointments' && filter === 'today') {
    return { today: true };
  }
  if (route === 'Approvals' && filter && ['leave', 'bill', 'product'].includes(filter)) {
    return { type: filter };
  }
  return undefined;
};

/** "2026-12-29", the date on the phone */
export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
