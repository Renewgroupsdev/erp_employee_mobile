import { accessAllows, getAccess } from '../../../core/access/accessStore';
import { ApprovalsService } from '../../approvals/service/approvalsService';
import { AppointmentsService } from '../../appointments/service/appointmentsService';
import { DashboardData } from '../../dashboard/model/dashboard.types';
import { FollowUpsService } from '../../followUps/service/followUpsService';
import { LeadsService } from '../../leads/service/leadsService';
import { Brief, BriefData, BriefPart, buildBrief, dayKey } from '../model/dailyBrief';
import { parseServerPopup } from '../model/serverBrief';

/** Runs only with the permission. A part that fails is left out: the others still show. */
const part = async (permission: string, load: () => Promise<BriefPart>): Promise<BriefPart | null> => {
  if (!accessAllows(getAccess(), permission)) {
    return null;
  }
  try {
    return await load();
  } catch {
    return null;
  }
};

/** Used only while the server sends no `popup`: the app counts by itself. dashboard = the answer of the dashboard API, which the dashboard loads anyway. Never throws. */
export const loadCounts = async (dashboard: DashboardData | null): Promise<BriefData> => {
  const today = dayKey();
  const [approvals, followUps, overdue, appointments] = await Promise.all([
    part('approvals.approve', async () => {
      const { items } = await ApprovalsService.list({ perPage: 100 });
      const waiting = items.filter(a => a.status === 'pending');
      return { count: waiting.length, names: waiting.map(a => a.requestedBy ?? '') };
    }),
    part('followups.list', async () => {
      const { items, pagination } = await FollowUpsService.list({ date: 'today', state: 'pending', perPage: 5 });
      return { count: pagination.total ?? items.length, names: items.map(f => f.name) };
    }),
    part('leads.list', async () => ({ count: (await LeadsService.stats()).overdue, names: [] })),
    part('appointments.list', async () => {
      const { items } = await AppointmentsService.list({ date: today, perPage: 100 });
      const open = items.filter(a => a.date === today && a.status === 'scheduled');
      return { count: open.length, names: open.map(a => a.name ?? '') };
    }),
  ]);
  return {
    approvals,
    followUps,
    overdue,
    appointments,
    notifications: dashboard?.unreadNotifications ?? 0,
    needsCheckIn: dashboard?.myDay?.marked === false && accessAllows(getAccess(), 'attendance.view'),
  };
};

/** The popup to show, or null. The server decides (`popup` of the dashboard API); without it the app counts by itself. Never throws. */
export const loadBrief = async (dashboard: DashboardData | null): Promise<Brief | null> => {
  if (dashboard?.popup) {
    return parseServerPopup(dashboard.popup);
  }
  const items = buildBrief(await loadCounts(dashboard));
  return items.length ? { items, once: true } : null;
};
