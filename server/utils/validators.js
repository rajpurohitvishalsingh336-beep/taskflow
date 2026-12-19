import mongoose from 'mongoose';

export const PRIORITIES = ['High', 'Medium', 'Low'];
export const STATUSES = ['Pending', 'In Progress', 'Completed'];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function validateRegisterInput(body = {}) {
  const errors = [];
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (name.length < 2 || name.length > 80) {
    errors.push({ field: 'name', message: 'Name must be between 2 and 80 characters.' });
  }
  if (!EMAIL_REGEX.test(email)) {
    errors.push({ field: 'email', message: 'Please provide a valid email address.' });
  }
  if (password.length < 6 || password.length > 128) {
    errors.push({ field: 'password', message: 'Password must be between 6 and 128 characters.' });
  }

  return { errors, data: { name, email, password } };
}

export function validateLoginInput(body = {}) {
  const errors = [];
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!EMAIL_REGEX.test(email)) {
    errors.push({ field: 'email', message: 'Valid email is required.' });
  }
  if (!password) {
    errors.push({ field: 'password', message: 'Password is required.' });
  }

  return { errors, data: { email, password } };
}

export function validateTaskInput(body = {}, { partial = false } = {}) {
  const errors = [];
  const data = {};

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
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    if (!partial && !category) {
      data.category = 'General';
    } else if (category.length > 50) {
      errors.push({ field: 'category', message: 'Category cannot exceed 50 characters.' });
    } else if (category) {
      data.category = category;
    } else if (partial) {
      data.category = 'General';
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
      const parsed = new Date(body.dueDate);
      if (Number.isNaN(parsed.getTime())) {
        errors.push({ field: 'dueDate', message: 'Due date must be a valid date.' });
      } else {
        data.dueDate = parsed;
      }
    }
  }

  return { errors, data };
}
