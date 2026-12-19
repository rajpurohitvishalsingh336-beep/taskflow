import mongoose from 'mongoose';
import { PRIORITIES, STATUSES } from '../utils/validators.js';

const taskSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Task must belong to a user'],
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: [2, 'Task title must be at least 2 characters'],
      maxlength: [150, 'Task title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      maxlength: [50, 'Category cannot exceed 50 characters'],
      default: 'General',
    },
    priority: {
      type: String,
      enum: {
        values: PRIORITIES,
        message: 'Priority must be High, Medium, or Low',
      },
      default: 'Medium',
      required: true,
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: 'Status must be Pending, In Progress, or Completed',
      },
      default: 'Pending',
      required: true,
    },
    dueDate: {
      type: Date,
      default: null,
      validate: {
        validator(value) {
          return value === null || value === undefined || (value instanceof Date && !Number.isNaN(value.getTime()));
        },
        message: 'Due date must be a valid calendar date or null',
      },
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Query-aligned compound indexes starting with user (no redundant standalone user index)
taskSchema.index({ user: 1, status: 1, dueDate: 1 });
taskSchema.index({ user: 1, createdAt: -1 });
taskSchema.index({ user: 1, priority: 1 });
taskSchema.index({ user: 1, updatedAt: -1 });
taskSchema.index({ title: 'text', description: 'text', category: 'text' });

taskSchema.pre('save', function syncCompletedAt(next) {
  if (this.isModified('status')) {
    if (this.status === 'Completed' && !this.completedAt) {
      this.completedAt = new Date();
    } else if (this.status !== 'Completed') {
      this.completedAt = null;
    }
  }
  next();
});

taskSchema.pre('findOneAndUpdate', function syncCompletedAtOnUpdate(next) {
  const update = this.getUpdate() || {};
  const nextStatus = update.status ?? update.$set?.status;
  if (nextStatus !== undefined) {
    if (!update.$set) update.$set = {};
    if (nextStatus === 'Completed') {
      update.$set.completedAt = update.$set.completedAt || new Date();
    } else {
      update.$set.completedAt = null;
    }
    this.setUpdate(update);
  }
  next();
});

const Task = mongoose.model('Task', taskSchema);
export default Task;
