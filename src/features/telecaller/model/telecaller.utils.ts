import { formatCurrency, formatDate } from '../../branchManager/model/branchManager.utils';
import { TelecallerMetric, TelecallerStats, TelecallerTask } from './telecaller.types';

/** Tiles of the "My work" grid, in screen order */
export const buildWorkMetrics = (s: TelecallerStats): TelecallerMetric[] => {
  const { taskCompletion, daysPresent, leaveLeft, lastPayslip } = s.work;
  const percent =
    taskCompletion.total > 0 ? Math.round((taskCompletion.done / taskCompletion.total) * 100) : 0;

  return [
    {
      key: 'taskCompletion',
      label: 'Task completion',
      value: `${taskCompletion.done}/${taskCompletion.total}`,
      caption: `${percent}% done`,
      tint: 'green',
    },
    {
      key: 'daysPresent',
      label: 'Days present',
      value: `${daysPresent.present}`,
      caption: `of ${daysPresent.workingDays} working days`,
      tint: 'blue',
    },
    {
      key: 'leaveLeft',
      label: 'Leave left',
      value: `${leaveLeft}`,
      caption: leaveLeft === 1 ? 'day' : 'days',
      tint: 'orange',
    },
    {
      key: 'lastPayslip',
      label: 'Last payslip',
      value: formatCurrency(lastPayslip.amount),
      caption: formatDate(lastPayslip.month, false),
      tint: 'purple',
    },
  ];
};

/** First `max` tasks, ready to show: name + readable date */
export const buildTaskRows = (tasks: readonly TelecallerTask[], max: number) =>
  tasks.slice(0, max).map(task => ({
    id: task.id,
    name: task.name,
    date: formatDate(task.date),
  }));

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Tiles of the "My day" grid, in screen order */
export const buildTelecallerMetrics = (s: TelecallerStats): TelecallerMetric[] => [
  {
    key: 'callsToday',
    label: 'Calls today',
    value: `${s.calls.today}`,
    caption: `of ${s.calls.target} target`,
    tint: 'blue',
  },
  {
    key: 'followUps',
    label: 'Follow-ups',
    value: `${s.followUps.dueToday}`,
    caption: s.followUps.overdue > 0 ? `${s.followUps.overdue} overdue` : 'due today',
    tint: 'orange',
  },
  {
    key: 'appointments',
    label: 'Appointments',
    value: `${s.appointments.today}`,
    caption: `${s.appointments.upcoming} upcoming`,
    tint: 'purple',
  },
  {
    key: 'conversion',
    label: 'My conversion',
    value: `${s.conversion.percent}%`,
    caption: `${s.conversion.converted} of ${plural(s.conversion.leads, 'lead')}`,
    tint: 'green',
  },
  {
    key: 'assignedLeads',
    label: 'Assigned leads',
    value: `${s.assignedLeads.total}`,
    caption: `${s.assignedLeads.new} new`,
    tint: 'pink',
  },
];
