import { AlertTriangle, CheckCircle2, Clock, Flame, Loader2 } from 'lucide-react';

const PRIORITY_STYLES = {
  High: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  Medium: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Low: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
};

const STATUS_STYLES = {
  Pending: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  'In Progress': 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  Completed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
};

export function PriorityBadge({ priority }) {
  const style = PRIORITY_STYLES[priority] || PRIORITY_STYLES.Medium;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style}`}
    >
      {priority === 'High' && <Flame className="h-3 w-3" />}
      {priority}
    </span>
  );
}

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Pending;
  const Icon =
    status === 'Completed'
      ? CheckCircle2
      : status === 'In Progress'
        ? Loader2
        : Clock;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style}`}
    >
      <Icon className="h-3 w-3" />
      {status}
    </span>
  );
}

export function OverdueBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800 ring-1 ring-inset ring-rose-600/25">
      <AlertTriangle className="h-3 w-3" />
      Overdue
    </span>
  );
}
