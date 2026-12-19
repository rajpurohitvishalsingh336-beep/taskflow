import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signToken } from '../utils/token.js';
import { validateLoginInput, validateRegisterInput } from '../utils/validators.js';

export const register = asyncHandler(async (req, res) => {
  const { errors, data } = validateRegisterInput(req.body);
  if (errors.length > 0) {
    throw new AppError(errors.map((e) => e.message).join(' '), 400, 'VALIDATION_ERROR', errors);
  }

  const existing = await User.findOne({ email: data.email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await User.hashPassword(data.password);
  const user = await User.create({
    name: data.name,
    email: data.email,
    passwordHash,
  });

  const token = signToken(user._id);

  res.status(201).json({
    success: true,
    token,
    user: user.toJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { errors, data } = validateLoginInput(req.body);
  if (errors.length > 0) {
    throw new AppError(errors.map((e) => e.message).join(' '), 400, 'VALIDATION_ERROR', errors);
  }

  const user = await User.findOne({ email: data.email }).select('+passwordHash');
  if (!user || !(await user.comparePassword(data.password))) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const token = signToken(user._id);

  res.status(200).json({
    success: true,
    token,
    user: user.toJSON(),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toJSON(),
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, currentPassword, newPassword } = req.body || {};
  const user = await User.findById(req.user._id).select('+passwordHash');

  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  if (name !== undefined) {
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      throw new AppError('Name must be between 2 and 80 characters.', 400, 'VALIDATION_ERROR');
    }
    user.name = trimmedName;
  }

  if (newPassword !== undefined && newPassword !== '') {
    if (!currentPassword) {
      throw new AppError('Current password is required to set a new password.', 400, 'VALIDATION_ERROR');
    }
    const matches = await user.comparePassword(currentPassword);
    if (!matches) {
      throw new AppError('Current password is incorrect.', 401, 'INVALID_CREDENTIALS');
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 128) {
      throw new AppError('New password must be between 6 and 128 characters.', 400, 'VALIDATION_ERROR');
    }
    user.passwordHash = await User.hashPassword(newPassword);
  }

  await user.save();

  res.status(200).json({
    success: true,
    user: user.toJSON(),
  });
});
