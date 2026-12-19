import Task from '../models/Task.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  PRIORITIES,
  STATUSES,
  escapeRegex,
  isValidObjectId,
  validateTaskInput,
} from '../utils/validators.js';

function getStartOfTodayUTC() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function computeTaskStats(tasks) {
  const todayStart = getStartOfTodayUTC();
  const total = tasks.length;
  let completed = 0;
  let pending = 0;
  let inProgress = 0;
  let highPriority = 0;
  let overdue = 0;

  for (const task of tasks) {
    if (task.status === 'Completed') completed += 1;
    else if (task.status === 'Pending') pending += 1;
    else if (task.status === 'In Progress') inProgress += 1;

    if (task.priority === 'High' && task.status !== 'Completed') {
      highPriority += 1;
    }

    if (task.dueDate && task.status !== 'Completed' && new Date(task.dueDate) < todayStart) {
      overdue += 1;
    }
  }

  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    total,
    completed,
    pending,
    inProgress,
    highPriority,
    overdue,
    completionRate,
  };
}

export const createTask = asyncHandler(async (req, res) => {
  const { errors, data } = validateTaskInput(req.body, { partial: false });
  if (errors.length > 0) {
    throw new AppError(errors.map((e) => e.message).join(' '), 400, 'VALIDATION_ERROR', errors);
  }

  const task = await Task.create({
    ...data,
    user: req.user._id,
  });

  res.status(201).json({
    success: true,
    task,
  });
});

export const getTasks = asyncHandler(async (req, res) => {
  const { search, priority, status, category, overdue, sortBy = 'createdAt', order = 'desc' } = req.query;

  const filter = { user: req.user._id };

  if (priority && priority !== 'all') {
    if (!PRIORITIES.includes(priority)) {
      throw new AppError(`Invalid priority filter: ${priority}`, 400, 'VALIDATION_ERROR');
    }
    filter.priority = priority;
  }

  if (status && status !== 'all') {
    if (!STATUSES.includes(status)) {
      throw new AppError(`Invalid status filter: ${status}`, 400, 'VALIDATION_ERROR');
    }
    filter.status = status;
  }

  if (category && category !== 'all') {
    filter.category = category.trim();
  }

  if (overdue === 'true') {
    filter.dueDate = { $ne: null, $lt: getStartOfTodayUTC() };
    filter.status = { $ne: 'Completed' };
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
  }

  const sortOrder = order === 'asc' ? 1 : -1;
  const sortMap = {
    createdAt: { createdAt: sortOrder },
    updatedAt: { updatedAt: sortOrder },
    dueDate: { dueDate: sortOrder, createdAt: -1 },
  };

  let tasks = await Task.find(filter).sort(sortMap[sortBy] || sortMap.createdAt).lean();

  // Keep null due dates after dated tasks when sorting by dueDate ascending, and sort priority cleanly in JS
  if (sortBy === 'dueDate' && sortOrder === 1) {
    tasks.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    });
  } else if (sortBy === 'priority') {
    const rank = { High: 1, Medium: 2, Low: 3 };
    tasks.sort((a, b) => sortOrder * (rank[a.priority] - rank[b.priority]));
  }

  // Always return overall user task stats for dashboard consistency
  const allUserTasks = await Task.find({ user: req.user._id }).select('status priority dueDate').lean();
  const stats = computeTaskStats(allUserTasks);

  res.status(200).json({
    success: true,
    count: tasks.length,
    stats,
    tasks,
  });
});

export const getTaskById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid task ID format.', 400, 'INVALID_ID');
  }

  const task = await Task.findById(id);
  if (!task) {
    throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
  }

  if (task.user.toString() !== req.user._id.toString()) {
    throw new AppError('You do not have permission to access this task.', 403, 'FORBIDDEN');
  }

  res.status(200).json({
    success: true,
    task,
  });
});

export const updateTask = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid task ID format.', 400, 'INVALID_ID');
  }

  const task = await Task.findById(id);
  if (!task) {
    throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
  }

  if (task.user.toString() !== req.user._id.toString()) {
    throw new AppError('You do not have permission to modify this task.', 403, 'FORBIDDEN');
  }

  const { errors, data } = validateTaskInput(req.body, { partial: true });
  if (errors.length > 0) {
    throw new AppError(errors.map((e) => e.message).join(' '), 400, 'VALIDATION_ERROR', errors);
  }

  if (Object.keys(data).length === 0) {
    throw new AppError('No valid fields provided for update.', 400, 'VALIDATION_ERROR');
  }

  Object.assign(task, data);
  await task.save();

  res.status(200).json({
    success: true,
    task,
  });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid task ID format.', 400, 'INVALID_ID');
  }

  const task = await Task.findById(id);
  if (!task) {
    throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
  }

  if (task.user.toString() !== req.user._id.toString()) {
    throw new AppError('You do not have permission to delete this task.', 403, 'FORBIDDEN');
  }

  await task.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Task deleted successfully.',
    id,
  });
});
