import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  ListTodo,
  Loader2,
  TrendingUp,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import TaskCard from '../components/TaskCard';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import { useTasks } from '../hooks/useTasks';
import { isTaskOverdue } from '../utils/dateUtils';

export default function DashboardPage() {
  const { tasks, stats, loading, error, editTask, removeTask } = useTasks({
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

  const activeTasks = tasks.filter((t) => t.status !== 'Completed');
  const overdueTasks = activeTasks.filter(isTaskOverdue);
  const recentActive = activeTasks.slice(0, 5);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Productivity Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time overview of your tasks, priorities, and completion progress.
          </p>
        </div>
        <Link
          to="/tasks"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          Manage all tasks
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {(error || mutationError) && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {mutationError || error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading your dashboard..." />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              title="Total Tasks"
              value={stats.total}
              subtitle={`${stats.overdue} overdue active`}
              icon={ListTodo}
              accent="indigo"
            />
            <StatCard
              title="Completed Tasks"
              value={stats.completed}
              subtitle="Finished tasks"
              icon={CheckCircle2}
              accent="emerald"
            />
            <StatCard
              title="Completion Rate"
              value={`${stats.completionRate}%`}
              subtitle={`${stats.completed} of ${stats.total} completed`}
              icon={TrendingUp}
              accent="violet"
            />
            <StatCard
              title="Pending Tasks"
              value={stats.pending}
              subtitle="Waiting to start"
              icon={Clock}
              accent="slate"
            />
            <StatCard
              title="In Progress"
              value={stats.inProgress}
              subtitle="Currently active"
              icon={Loader2}
              accent="amber"
            />
            <StatCard
              title="High Priority"
              value={stats.highPriority}
              subtitle="Active urgent tasks"
              icon={Flame}
              accent="rose"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Completion Progress</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Overall ratio of completed vs remaining tasks
                  </p>
                </div>
                <span className="text-lg font-bold text-indigo-600">{stats.completionRate}%</span>
              </div>
              <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 transition-all duration-500"
                  style={{ width: `${stats.completionRate}%` }}
                />
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-100 pt-5 text-center">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Pending</p>
                  <p className="mt-1 text-lg font-bold text-slate-800">{stats.pending}</p>
                </div>
                <div className="rounded-xl bg-indigo-50/70 p-3">
                  <p className="text-xs text-indigo-600">In Progress</p>
                  <p className="mt-1 text-lg font-bold text-indigo-700">{stats.inProgress}</p>
                </div>
                <div className="rounded-xl bg-emerald-50/70 p-3">
                  <p className="text-xs text-emerald-600">Completed</p>
                  <p className="mt-1 text-lg font-bold text-emerald-700">{stats.completed}</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-rose-500" />
                <h2 className="text-base font-semibold text-slate-900">Overdue Attention</h2>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Tasks past their due date that are not completed yet.
              </p>

              {overdueTasks.length === 0 ? (
                <div className="mt-6 rounded-xl bg-emerald-50/70 p-4 text-sm text-emerald-800">
                  Great job! You have no overdue tasks right now.
                </div>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {overdueTasks.slice(0, 4).map((task) => (
                    <li key={task._id}>
                      <Link
                        to={`/tasks/${task._id}`}
                        className="flex items-center justify-between rounded-xl border border-rose-100 bg-rose-50/40 px-3.5 py-2.5 text-sm hover:bg-rose-50 transition-colors"
                      >
                        <span className="truncate font-medium text-slate-900">{task.title}</span>
                        <span className="ml-2 shrink-0 text-xs font-semibold text-rose-600">
                          {task.priority}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Active Task Overview</h2>
              <Link
                to="/tasks"
                className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                See all ({tasks.length})
              </Link>
            </div>

            {recentActive.length === 0 ? (
              <EmptyState
                title="No active tasks"
                description="All caught up! Create a new task to keep your momentum going."
              />
            ) : (
              <div className="space-y-3">
                {recentActive.map((task) => (
                  <TaskCard
                    key={task._id}
                    task={task}
                    isUpdating={updatingIds.has(task._id)}
                    onStatusChange={handleStatusChange}
                    onDeleteClick={setDeleteTarget}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Task"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
