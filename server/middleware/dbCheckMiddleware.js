import { isDatabaseConnected } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

export function requireDatabase(_req, _res, next) {
  if (!isDatabaseConnected()) {
    return next(
      new AppError(
        'Database connection unavailable. Please verify MongoDB is running.',
        503,
        'DB_UNAVAILABLE'
      )
    );
  }
  return next();
}
