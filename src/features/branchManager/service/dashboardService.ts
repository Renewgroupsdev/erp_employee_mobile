import { Api, ENDPOINTS } from '../../../core/api';
import {
  BranchStats,
  DashboardResponse,
  SectionRecord,
  SectionRecordsResponse,
} from '../model/branchManager.types';

/** Key of the dashboard data source backed by GET branch-manager/dashboard */
export const BRANCH_MANAGER_STATS_SOURCE = 'branchManagerStats';

/** What the source holds: the mapped response */
export type BranchDashboardData = ReturnType<typeof mapDashboard>;

/** API response -> the flat shape the screens use */
export const mapDashboard = (res: DashboardResponse) => {
  const d = res.data;
  const stats: BranchStats = {
    staffTotal: d.staff.total,
    staffPresent: d.staff.present,
    staffOnLeave: d.staff.on_leave,
    staffLate: d.staff.late,

    walkInsToday: d.walk_ins.today,
    walkInsNew: d.walk_ins.new,
    walkInsReturning: d.walk_ins.returning,
    walkInsYesterday: d.walk_ins.yesterday,

    billsGenerated: d.bills.generated,
    billsPending: d.bills.pending,
    billsCancelled: d.bills.cancelled,

    paymentCollected: d.payments.collected,
    paymentCash: d.payments.cash,
    paymentCard: d.payments.card,
    paymentUpi: d.payments.upi,
    paymentDue: d.payments.due,

    // Optional: shown only when the API sends them
    ...(d.bills.amount !== undefined && { billsAmount: d.bills.amount }),
    ...(d.leads && {
      leadsNew: d.leads.new,
      leadsConvertedPercent: d.leads.converted_percent,
    }),
    ...(d.appointments && {
      appointmentsTotal: d.appointments.total,
      ...(d.appointments.today !== undefined && { appointmentsToday: d.appointments.today }),
    }),
    ...(d.lead_sources && { leadSources: d.lead_sources }),
    ...(d.stock && { stockValue: d.stock.value }),
    ...(d.walk_ins.converted !== undefined && { walkInsConverted: d.walk_ins.converted }),
    ...(d.walk_ins.payment && {
      walkInPayment: {
        amount: d.walk_ins.payment.amount,
        paidCount: d.walk_ins.payment.paid_count,
      },
    }),
    ...(d.call_center && {
      callCenter: {
        calls: {
          total: d.call_center.calls.total,
          answered: d.call_center.calls.answered,
          missed: d.call_center.calls.missed,
          avgTalkSeconds: d.call_center.calls.avg_talk_seconds,
        },
        team: d.call_center.team,
      },
    }),
    ...(d.stock_alerts && {
      stockAlerts: {
        value: d.stock_alerts.value,
        units: d.stock_alerts.units,
        products: d.stock_alerts.products,
        lowThreshold: d.stock_alerts.low_threshold,
        expiryWindowDays: d.stock_alerts.expiry_window_days,
        lowStock: d.stock_alerts.low_stock,
        expiring: d.stock_alerts.expiring?.map(e => ({
          id: e.id,
          name: e.name,
          location: e.location,
          batch: e.batch,
          units: e.units,
          expiryDate: e.expiry_date,
        })),
      },
    }),
    ...(d.revenue && {
      revenue: {
        series: d.revenue.series,
        totalIncome: d.revenue.total_income,
        totalExpense: d.revenue.total_expense,
        profitMargin: d.revenue.profit_margin,
        toCollect: d.revenue.to_collect,
      },
    }),
    ...(d.treatments && {
      treatmentsDone: d.treatments.done,
      treatmentsInProgress: d.treatments.in_progress,
      treatmentsScheduled: d.treatments.scheduled,
    }),
    ...(d.products && {
      productsSold: d.products.sold,
      productsLowStock: d.products.low_stock,
      productsOutOfStock: d.products.out_of_stock,
    }),
  };
  return {
    stats,
    pendingApprovals: d.pending_approvals ?? 0,
    unreadNotifications: d.unread_notifications ?? 0,
  };
};

export const DashboardService = {
  /** Full list for one grid card (attendance, walkIn, bill, treatment, product, payment) */
  async sectionRecords(key: string, signal?: AbortSignal): Promise<SectionRecord[]> {
    const res = await Api.get<SectionRecordsResponse>(ENDPOINTS.sectionRecords(key), { signal });
    return (res.data.records ?? []).map(r => ({ ...r, id: String(r.id) }));
  },

  async fetch(signal?: AbortSignal) {
    const res = await Api.get<DashboardResponse>(ENDPOINTS.DASHBOARD, { signal });
    return mapDashboard(res);
  },
};
