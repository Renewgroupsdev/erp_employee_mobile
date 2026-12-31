/** HR Tasks & Tracking: types for GET hr/tasks (dates are ISO "YYYY-MM-DD") */
export const TASK_STATUSES = ['Not started', 'In progress', 'Completed', 'Blocked'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export interface TeamTask {
  id: string;
  employeeId: string;
  employeeName: string;
  designation: string;
  branch: string;
  department: string;
  taskType: string;
  title: string;
  status: TaskStatus;
  plannedStart?: string;
  dueDate: string;
  completedOn?: string;
  /** "Pending" until rated, then e.g. "Achieved" */
  resultStatus?: string;
  resultMetric?: string;
  notes?: string;
}

export interface TeamProgress {
  employeeId: string;
  name: string;
  designation: string;
  total: number;
  done: number;
  percent: number;
}

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
};

export const isOverdue = (t: TeamTask, today = todayIso()) => t.status !== 'Completed' && !!t.dueDate && t.dueDate < today;

export const taskSummary = (tasks: readonly TeamTask[]) => {
  const count = (s: TaskStatus) => tasks.filter(t => t.status === s).length;
  const rated = tasks.filter(t => t.resultStatus && t.resultStatus !== 'Pending');
  const done = count('Completed');
  return {
    total: tasks.length,
    done,
    percent: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
    inProgress: count('In progress'),
    notStarted: count('Not started'),
    blocked: count('Blocked'),
    overdue: tasks.filter(t => isOverdue(t)).length,
    rated: rated.length,
    achieved: rated.filter(t => t.resultStatus === 'Achieved').length,
  };
};

export const teamProgress = (tasks: readonly TeamTask[]): TeamProgress[] => {
  const map = new Map<string, TeamProgress>();
  tasks.forEach(t => {
    const id = String(t.employeeId);
    const row = map.get(id) ?? { employeeId: id, name: t.employeeName, designation: t.designation, total: 0, done: 0, percent: 0 };
    row.total += 1;
    row.done += t.status === 'Completed' ? 1 : 0;
    row.percent = Math.round((row.done / row.total) * 100);
    map.set(id, row);
  });
  return Array.from(map.values());
};
