import { isDatabaseConnected } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

export function requireDatabase(_req, _res, next) {
  if (!isDatabaseConnected()) {
    return next(
      new AppError(
        'Service temporarily unavailable. Please try again later.',
        503,
        'DB_UNAVAILABLE'
      )
    );
  }
  return next();
}
