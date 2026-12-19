import { Link } from 'react-router-dom';
import { Calendar, Eye, Folder, Pencil, Trash2 } from 'lucide-react';
import { OverdueBadge, PriorityBadge, StatusBadge } from './Badge';
import { formatDate, isTaskOverdue } from '../utils/dateUtils';

export default function TaskCard({ task, onStatusChange, onDeleteClick, updatingId }) {
  const overdue = isTaskOverdue(task);
  const isUpdating = updatingId === task._id;

  return (
    <div
      className={`group rounded-2xl border bg-white p-5 shadow-sm transition-all duration-200 hover:shadow-md ${
        overdue ? 'border-rose-200/90 bg-rose-50/15' : 'border-slate-200/80'
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge priority={task.priority} />
            <StatusBadge status={task.status} />
            {overdue && <OverdueBadge />}
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700">
              <Folder className="h-3 w-3" />
              {task.category}
            </span>
          </div>

          <Link
            to={`/tasks/${task._id}`}
            className="mt-3 block text-base font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1"
          >
            {task.title}
          </Link>

          {task.description ? (
            <p className="mt-1 text-sm text-slate-600 line-clamp-2">{task.description}</p>
          ) : (
            <p className="mt-1 text-sm italic text-slate-400">No description provided.</p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
            <span className={`inline-flex items-center gap-1.5 ${overdue ? 'font-semibold text-rose-600' : ''}`}>
              <Calendar className="h-3.5 w-3.5" />
              Due: {formatDate(task.dueDate)}
            </span>
            <span>Updated: {formatDate(task.updatedAt)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
          <select
            aria-label={`Change status for ${task.title}`}
            value={task.status}
            disabled={isUpdating}
            onChange={(e) => onStatusChange(task._id, e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none disabled:opacity-50"
          >
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <div className="flex items-center gap-1">
            <Link
              to={`/tasks/${task._id}`}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 transition-colors"
              title="View details"
            >
              <Eye className="h-4 w-4" />
            </Link>
            <Link
              to={`/tasks/${task._id}/edit`}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 transition-colors"
              title="Edit task"
            >
              <Pencil className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => onDeleteClick(task)}
              className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
              title="Delete task"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
