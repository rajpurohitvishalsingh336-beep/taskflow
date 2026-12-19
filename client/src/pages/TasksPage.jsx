import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Plus, Search, SlidersHorizontal } from 'lucide-react';
import TaskCard from '../components/TaskCard';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import { useTasks } from '../hooks/useTasks';

export default function TasksPage() {
  const { tasks, filters, setFilters, loading, error, editTask, removeTask } = useTasks({
    sortBy: 'dueDate',
    order: 'asc',
  });

  const [updatingIds, setUpdatingIds] = useState(() => new Set());
  const [mutationError, setMutationError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const handleStatusChange = async (id, status) => {
    setMutationError('');
    setUpdatingIds((prev) => new Set(prev).add(id));
    try {
      await editTask(id, { status });
    } catch (err) {
      setMutationError(err.message || 'Failed to update task status.');
    } finally {
      setUpdatingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setMutationError('');
    setDeleting(true);
    try {
      await removeTask(deleteTarget._id);
      setDeleteTarget(null);
    } catch (err) {
      setMutationError(err.message || 'Failed to delete task.');
    } finally {
      setDeleting(false);
    }
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      priority: 'all',
      status: 'all',
      overdue: false,
      sortBy: 'dueDate',
      order: 'asc',
    });
  };

  const activeTasks = tasks.filter((t) => t.status !== 'Completed');
  const completedTasks = tasks.filter((t) => t.status === 'Completed');

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">All Tasks</h1>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter, prioritize, and track your active and completed tasks.
          </p>
        </div>
        <Link
          to="/tasks/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-violet-700 transition-all"
        >
          <Plus className="h-4 w-4" />
          Create Task
        </Link>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              placeholder="Search title, description, category..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by priority"
              value={filters.priority}
              onChange={(e) => setFilters((prev) => ({ ...prev, priority: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
            >
              <option value="all">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by status"
              value={filters.status}
              onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Sort tasks"
              value={`${filters.sortBy}:${filters.order}`}
              onChange={(e) => {
                const [sortBy, order] = e.target.value.split(':');
                setFilters((prev) => ({ ...prev, sortBy, order }));
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
            >
              <option value="dueDate:asc">Due Date (Soonest)</option>
              <option value="dueDate:desc">Due Date (Latest)</option>
              <option value="priority:asc">Priority (High First)</option>
              <option value="createdAt:desc">Newest Created</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-2 md:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={filters.overdue}
                onChange={(e) => setFilters((prev) => ({ ...prev, overdue: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Overdue only
            </label>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              title="Reset filters"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {(error || mutationError) && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {mutationError || error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Fetching tasks..." />
      ) : tasks.length === 0 ? (
        <EmptyState
          title="No matching tasks"
          description="Try clearing your search or filters, or create a brand-new task."
          actionLabel="Create Task"
          actionTo="/tasks/new"
        />
      ) : (
        <div className="space-y-8">
          {activeTasks.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                  Active Tasks ({activeTasks.length})
                </h2>
              </div>
              <div className="space-y-3">
                {activeTasks.map((task) => (
                  <TaskCard
                    key={task._id}
                    task={task}
                    isUpdating={updatingIds.has(task._id)}
                    onStatusChange={handleStatusChange}
                    onDeleteClick={setDeleteTarget}
                  />
                ))}
              </div>
            </section>
          )}

          {completedTasks.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-emerald-700">
                  Completed Tasks ({completedTasks.length})
                </h2>
              </div>
              <div className="space-y-3 opacity-90">
                {completedTasks.map((task) => (
                  <TaskCard
                    key={task._id}
                    task={task}
                    isUpdating={updatingIds.has(task._id)}
                    onStatusChange={handleStatusChange}
                    onDeleteClick={setDeleteTarget}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Task"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
