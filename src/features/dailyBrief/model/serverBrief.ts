import { Tint } from '../../../shared/ui/tint';
import { Brief, BriefItem, BriefTarget } from './dailyBrief';

/**
 * The popup as the server sends it: `popup` in GET dashboard. Contract: docs/EMPLOYEE_ONBOARDING_API.md
 * Everything may be missing or null: the app must never break on it.
 */
export interface ServerPopup {
  status?: boolean | number | null;
  /** Old name of `status` */
  show?: boolean | number | null;
  message?: string | null;
  canClose?: boolean | null;
  repeat?: string | null;
  title?: string | null;
  subtitle?: string | null;
  button?: string | null;
  items?: ServerPopupItem[] | null;
}

export interface ServerPopupItem {
  key?: string | null;
  title?: string | null;
  text?: string | null;
  count?: number | string | null;
  tint?: string | null;
  icon?: string | null;
  route?: string | null;
  tab?: string | null;
  filter?: string | null;
  deadline?: string | null;
}

const TINTS: readonly string[] = ['primary', 'blue', 'orange', 'purple', 'green', 'pink'];
const ROUTES: readonly string[] = ['Notifications', 'AttendanceHistory', 'Approvals', 'Leads', 'FollowUps', 'Appointments', 'Customers', 'HRManagement', 'CallCenter', 'Branch', 'Franchise', 'Inventory', 'Treatments', 'Chat', 'Onboarding'];

const text = (v: unknown) => (v === null || v === undefined ? '' : String(v).trim());

/** An unknown screen = no target: the row is only information */
const targetOf = (i: ServerPopupItem): BriefTarget | undefined => {
  if (i.route && ROUTES.includes(i.route)) {
    return { route: i.route as BriefTarget['route'], filter: text(i.filter) || undefined };
  }
  return i.tab ? { tab: i.tab } : undefined;
};

/** null = the server said: do not show */
export const parseServerPopup = (p: ServerPopup): Brief | null => {
  const status = p.status ?? p.show;
  if (status === false || status === 0) {
    return null;
  }
  const items = (Array.isArray(p.items) ? p.items : [])
    .filter(i => i && text(i.title))
    .map(
      (i, n): BriefItem => ({
        key: `${text(i.key)}-${n}`,
        title: text(i.title),
        text: text(i.text),
        count: Number(i.count) > 0 ? Number(i.count) : undefined,
        tint: (TINTS.includes(text(i.tint)) ? i.tint : 'primary') as Tint,
        icon: text(i.icon),
        deadline: text(i.deadline) || undefined,
        target: targetOf(i),
      }),
    );
  return items.length
    ? {
        title: text(p.title) || undefined,
        subtitle: text(p.subtitle) || undefined,
        button: text(p.button) || undefined,
        message: text(p.message) || undefined,
        locked: p.canClose === false,
        once: p.repeat === 'once',
        items,
      }
    : null;
};
