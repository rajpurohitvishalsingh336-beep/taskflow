import { Link } from 'react-router-dom';
import { ClipboardList, Plus } from 'lucide-react';

export default function EmptyState({
  title = 'No tasks found',
  description = 'Get started by creating a new task or adjusting your filters.',
  actionLabel = 'Create Task',
  actionTo = '/tasks/new',
  onAction,
}) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
        <ClipboardList className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">{description}</p>
      {actionLabel && (
        <div className="mt-6">
          {onAction ? (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              {actionLabel}
            </button>
          ) : (
            <Link
              to={actionTo}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              {actionLabel}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
