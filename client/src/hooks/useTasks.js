import { useCallback, useEffect, useState } from 'react';
import {
  createTask as createTaskApi,
  deleteTask as deleteTaskApi,
  fetchTasks,
  updateTask as updateTaskApi,
} from '../services/taskService';

const DEFAULT_STATS = {
  total: 0,
  completed: 0,
  pending: 0,
  inProgress: 0,
  highPriority: 0,
  overdue: 0,
  completionRate: 0,
};

export function useTasks(initialFilters = {}) {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(DEFAULT_STATS);
  const [filters, setFilters] = useState({
    search: '',
    priority: 'all',
    status: 'all',
    overdue: false,
    sortBy: 'dueDate',
    order: 'asc',
    ...initialFilters,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTasks = useCallback(
    async (overrideFilters) => {
      const activeFilters = overrideFilters || filters;
      setLoading(true);
      setError('');
      try {
        const params = {
          search: activeFilters.search,
          priority: activeFilters.priority,
          status: activeFilters.status,
          sortBy: activeFilters.sortBy,
          order: activeFilters.order,
          ...(activeFilters.overdue ? { overdue: 'true' } : {}),
        };
        const data = await fetchTasks(params);
        setTasks(data.tasks || []);
        setStats(data.stats || DEFAULT_STATS);
      } catch (err) {
        setError(err.message || 'Failed to load tasks.');
      } finally {
        setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const addTask = useCallback(
    async (payload) => {
      const data = await createTaskApi(payload);
      await loadTasks();
      return data.task;
    },
    [loadTasks]
  );

  const editTask = useCallback(
    async (id, payload) => {
      const data = await updateTaskApi(id, payload);
      await loadTasks();
      return data.task;
    },
    [loadTasks]
  );

  const removeTask = useCallback(
    async (id) => {
      await deleteTaskApi(id);
      await loadTasks();
    },
    [loadTasks]
  );

  return {
    tasks,
    stats,
    filters,
    setFilters,
    loading,
    error,
    reload: loadTasks,
    addTask,
    editTask,
    removeTask,
  };
}
