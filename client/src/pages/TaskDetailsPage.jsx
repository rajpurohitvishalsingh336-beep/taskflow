import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Folder, Pencil, Trash2 } from 'lucide-react';
import { OverdueBadge, PriorityBadge, StatusBadge } from '../components/Badge';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import { deleteTask, fetchTaskById, updateTask } from '../services/taskService';
import { formatDate, formatDateTime, isTaskOverdue } from '../utils/dateUtils';

export default function TaskDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchTaskById(id)
      .then((data) => {
        if (active) setTask(data.task);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load task details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleStatusChange = async (nextStatus) => {
    setUpdating(true);
    try {
      const data = await updateTask(id, { status: nextStatus });
      setTask(data.task);
    } catch (err) {
      setError(err.message || 'Failed to update status.');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteTask(id);
      navigate('/tasks', { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to delete task.');
      setDeleting(false);
      setShowDeleteModal(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading task details..." />;
  }

  if (error || !task) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
        <p className="text-sm font-medium text-rose-700">{error || 'Task not found.'}</p>
        <Link
          to="/tasks"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All Tasks
        </Link>
      </div>
    );
  }

  const overdue = isTaskOverdue(task);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/tasks"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Tasks
        </Link>

        <div className="flex items-center gap-2.5">
          <Link
            to={`/tasks/${task._id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Pencil className="h-4 w-4" />
            Edit
          </Link>
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <PriorityBadge priority={task.priority} />
          <StatusBadge status={task.status} />
          {overdue && <OverdueBadge />}
          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700">
            <Folder className="h-3 w-3" />
            {task.category}
          </span>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-slate-900">{task.title}</h1>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
            {task.description || 'No description provided for this task.'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-3 border border-slate-100">
          <div>
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" /> Due Date
            </p>
            <p className={`mt-1 text-sm font-semibold ${overdue ? 'text-rose-600' : 'text-slate-900'}`}>
              {formatDate(task.dueDate)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" /> Created
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">{formatDateTime(task.createdAt)}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" /> Last Updated
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">{formatDateTime(task.updatedAt)}</p>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5 flex flex-wrap items-center justify-between gap-4">
          <span className="text-sm font-medium text-slate-700">Quick Status Update</span>
          <div className="flex flex-wrap gap-2">
            {['Pending', 'In Progress', 'Completed'].map((statusOption) => (
              <button
                key={statusOption}
                type="button"
                disabled={updating || task.status === statusOption}
                onClick={() => handleStatusChange(statusOption)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                  task.status === statusOption
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                } disabled:opacity-60`}
              >
                {statusOption}
              </button>
            ))}
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={showDeleteModal}
        title="Delete Task"
        message={`Are you sure you want to delete "${task.title}"? This action cannot be undone.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
}
