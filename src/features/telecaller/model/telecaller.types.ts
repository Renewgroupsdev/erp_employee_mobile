/**
 * Numbers on the telecaller dashboard.
 * Shape is ours until the telecaller endpoint is confirmed:
 * the mapper for the real response goes in service/telecallerService.ts.
 */
export type CallStatus = 'online' | 'offline';

export interface TelecallerStats {
  /** Shown in the dashboard header */
  callStatus: CallStatus;
  calls: { today: number; target: number };
  followUps: { dueToday: number; overdue: number };
  appointments: { today: number; upcoming: number };
  conversion: { percent: number; converted: number; leads: number };
  assignedLeads: { total: number; new: number };

  /** "My work": the employee's own task / attendance / leave / pay numbers */
  work: {
    taskCompletion: { done: number; total: number };
    daysPresent: { present: number; workingDays: number };
    leaveLeft: number;
    /** month = any ISO date inside the payslip month, e.g. "2026-10-01" */
    lastPayslip: { amount: number; month: string };
  };

  /** Tasks added for the employee, newest first. The dashboard shows the first few. */
  tasks: TelecallerTask[];
}

export interface TelecallerTask {
  id: string;
  name: string;
  /** ISO date, e.g. "2026-11-27" */
  date: string;
}

export type TelecallerMetricKey =
  | 'callsToday'
  | 'followUps'
  | 'appointments'
  | 'conversion'
  | 'assignedLeads'
  | 'taskCompletion'
  | 'daysPresent'
  | 'leaveLeft'
  | 'lastPayslip'
  | 'totalIncome'
  | 'totalExpense'
  | 'profitMargin'
  | 'toCollect';

export type TelecallerMetricTint = 'blue' | 'orange' | 'purple' | 'green' | 'pink';

/** One small tile of the "My day" grid */
export interface TelecallerMetric {
  key: TelecallerMetricKey;
  label: string;
  value: string;
  caption: string;
  tint: TelecallerMetricTint;
}
