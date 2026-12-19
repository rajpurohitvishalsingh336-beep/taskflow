import mongoose from 'mongoose';

export const PRIORITIES = ['High', 'Medium', 'Low'];
export const STATUSES = ['Pending', 'In Progress', 'Completed'];

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ISO_DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

const TASK_ALLOWED_FIELDS = new Set(['title', 'description', 'category', 'priority', 'status', 'dueDate']);

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function isValidObjectId(id) {
  return typeof id === 'string' && OBJECT_ID_REGEX.test(id) && mongoose.Types.ObjectId.isValid(id);
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function isValidEmail(email) {
  if (typeof email !== 'string' || email.length === 0 || email.length > 254) return false;
  if (email.includes('..') || !EMAIL_REGEX.test(email)) return false;
  const [local, domain] = email.split('@');
  if (!local || local.length > 64 || !domain || domain.length > 253) return false;
  const labels = domain.split('.');
  return labels.length >= 2 && labels.every((lbl) => lbl.length >= 1 && lbl.length <= 63 && !lbl.startsWith('-') && !lbl.endsWith('-'));
}

export function parseStrictISODate(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();

  const dateOnly = ISO_DATE_ONLY_REGEX.exec(trimmed);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]);
    const day = Number(dateOnly[3]);
    if (year < 1970 || year > 2100) return null;
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() !== month - 1 ||
      parsed.getUTCDate() !== day
    ) {
      return null; // Rejects calendar rollovers like 2026-02-30
    }
    return parsed;
  }

  if (ISO_DATETIME_REGEX.test(trimmed)) {
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      const year = parsed.getUTCFullYear();
      if (year >= 1970 && year <= 2100) return parsed;
    }
  }

  return null;
}

export function validateRegisterInput(body) {
  if (!isPlainObject(body)) {
    return { errors: [{ field: 'body', message: 'Request body must be a JSON object.' }], data: {} };
  }

  const errors = [];
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (name.length < 2 || name.length > 80) {
    errors.push({ field: 'name', message: 'Name must be between 2 and 80 characters.' });
  }
  if (!isValidEmail(email)) {
    errors.push({ field: 'email', message: 'Please provide a valid email address.' });
  }
  if (password.length < 6 || password.length > 128) {
    errors.push({ field: 'password', message: 'Password must be between 6 and 128 characters.' });
  }

  return { errors, data: { name, email, password } };
}

export function validateLoginInput(body) {
  if (!isPlainObject(body)) {
    return { errors: [{ field: 'body', message: 'Request body must be a JSON object.' }], data: {} };
  }

  const errors = [];
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!isValidEmail(email)) {
    errors.push({ field: 'email', message: 'Valid email is required.' });
  }
  if (!password) {
    errors.push({ field: 'password', message: 'Password is required.' });
  }

  return { errors, data: { email, password } };
}

export function validateProfileUpdateInput(body) {
  if (!isPlainObject(body)) {
    return { errors: [{ field: 'body', message: 'Request body must be a JSON object.' }], data: {} };
  }

  const errors = [];
  const data = {};

  if (body.name !== undefined) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 2 || name.length > 80) {
      errors.push({ field: 'name', message: 'Name must be between 2 and 80 characters.' });
    } else {
      data.name = name;
    }
  }

  if (body.newPassword !== undefined && body.newPassword !== '') {
    if (typeof body.currentPassword !== 'string' || !body.currentPassword) {
      errors.push({ field: 'currentPassword', message: 'Current password is required to set a new password.' });
    } else {
      data.currentPassword = body.currentPassword;
    }
    if (typeof body.newPassword !== 'string' || body.newPassword.length < 6 || body.newPassword.length > 128) {
      errors.push({ field: 'newPassword', message: 'New password must be between 6 and 128 characters.' });
    } else {
      data.newPassword = body.newPassword;
    }
  }

  return { errors, data };
}

export function validateTaskInput(body, { partial = false } = {}) {
  if (!isPlainObject(body)) {
    return { errors: [{ field: 'body', message: 'Request body must be a JSON object.' }], data: {} };
  }

  const errors = [];
  const data = {};

  for (const key of Object.keys(body)) {
    if (!TASK_ALLOWED_FIELDS.has(key)) {
      errors.push({ field: key, message: `Unsupported field: ${key}.` });
    }
  }

  if (!partial || body.title !== undefined) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 2 || title.length > 150) {
      errors.push({ field: 'title', message: 'Title must be between 2 and 150 characters.' });
    } else {
      data.title = title;
    }
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      errors.push({ field: 'description', message: 'Description must be text.' });
    } else if (body.description.trim().length > 2000) {
      errors.push({ field: 'description', message: 'Description cannot exceed 2000 characters.' });
    } else {
      data.description = body.description.trim();
    }
  }

  if (!partial || body.category !== undefined) {
    if (body.category === undefined) {
      data.category = 'General';
    } else if (typeof body.category !== 'string') {
      errors.push({ field: 'category', message: 'Category must be text.' });
    } else {
      const category = body.category.trim();
      if (!partial && !category) {
        data.category = 'General';
      } else if (partial && !category) {
        errors.push({ field: 'category', message: 'Category cannot be empty.' });
      } else if (category.length > 50) {
        errors.push({ field: 'category', message: 'Category cannot exceed 50 characters.' });
      } else {
        data.category = category;
      }
    }
  }

  if (body.priority !== undefined) {
    if (!PRIORITIES.includes(body.priority)) {
      errors.push({ field: 'priority', message: `Priority must be one of: ${PRIORITIES.join(', ')}.` });
    } else {
      data.priority = body.priority;
    }
  } else if (!partial) {
    data.priority = 'Medium';
  }

  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) {
      errors.push({ field: 'status', message: `Status must be one of: ${STATUSES.join(', ')}.` });
    } else {
      data.status = body.status;
    }
  } else if (!partial) {
    data.status = 'Pending';
  }

  if (body.dueDate !== undefined) {
    if (body.dueDate === null || body.dueDate === '') {
      data.dueDate = null;
    } else {
      const parsed = parseStrictISODate(body.dueDate);
      if (!parsed) {
        errors.push({ field: 'dueDate', message: 'Due date must be a valid ISO date (YYYY-MM-DD).' });
      } else {
        data.dueDate = parsed;
      }
    }
  }

  return { errors, data };
}
