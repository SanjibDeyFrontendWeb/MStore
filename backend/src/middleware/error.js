import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';

export function notFound(req, _res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Central error handler — the ONLY place that writes error responses.
 * Translates Mongoose / JWT / JSON errors into clean status codes and never leaks stack traces.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let status = err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  let details = err.details;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    message = details[0]?.message || 'Validation failed';
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid ${err.path}: ${JSON.stringify(err.value)}`;
  } else if (err?.code === 11000) {
    status = 409;
    const key = Object.keys(err.keyValue || {})[0] || 'field';
    const field = key === 'phoneKey' ? 'phone' : key;
    message = field === 'phone' ? 'An account with this phone number already exists' : `A record with this ${field} already exists`;
    details = [{ field, message }];
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON body';
  } else if (err?.type === 'entity.too.large') {
    status = 413;
    message = 'Request body too large';
  }

  const isServerError = status >= 500;
  if (isServerError) console.error('✖ Unhandled error:', err);

  const body = {
    success: false,
    message: isServerError && env.nodeEnv === 'production' ? 'Internal server error' : message,
  };
  if (details) body.details = details;
  if (err.code === 'TOKEN_EXPIRED') body.code = 'TOKEN_EXPIRED';

  res.status(status).json(body);
}

export { ApiError };
