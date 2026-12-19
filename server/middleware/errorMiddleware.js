import { AppError } from '../utils/AppError.js';

export function notFound(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.path}`, 404, 'NOT_FOUND'));
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'An unexpected server error occurred.';
  let details = null;

  if (err instanceof AppError || err.isOperational) {
    statusCode = err.statusCode || 500;
    code = err.code || 'APP_ERROR';
    message = err.message;
    details = err.details || null;
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Malformed JSON payload.';
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'Request payload exceeds size limit.';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    details = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    message = details.map((d) => d.message).join(' ');
  } else if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid ${err.path} format.`;
  } else if (err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_KEY';
    const dupField = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `${dupField.charAt(0).toUpperCase() + dupField.slice(1)} already exists.`;
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Invalid authentication token.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
    message = 'Your session has expired. Please log in again.';
  } else if (
    err.name === 'MongoServerSelectionError' ||
    err.name === 'MongoNetworkError' ||
    err.name === 'MongoNotConnectedError'
  ) {
    statusCode = 503;
    code = 'DB_UNAVAILABLE';
    message = 'Service temporarily unavailable. Please try again later.';
  } else if (Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode < 500) {
    statusCode = err.statusCode;
    code = err.code || 'BAD_REQUEST';
    message = err.message || 'Invalid request.';
  }

  const payload = {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  };

  if (process.env.NODE_ENV === 'development' && statusCode >= 500) {
    payload.error.stack = err.stack;
  }

  res.status(statusCode).json(payload);
}
