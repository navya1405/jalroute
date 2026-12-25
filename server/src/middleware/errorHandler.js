import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';

function toAppError(error) {
  if (error instanceof AppError) return error;
  if (error.type === 'entity.parse.failed') {
    return AppError.validation([], 'The request body is not valid JSON');
  }
  // Other body parser errors, such as a body that is too large.
  if (error.type && error.status >= 400 && error.status < 500) {
    return new AppError(error.status, 'VALIDATION_ERROR', error.message);
  }
  if (error instanceof mongoose.Error.ValidationError) {
    const details = Object.values(error.errors).map((e) => ({ field: e.path, message: e.message }));
    return AppError.validation(details);
  }
  if (error.code === 11000) return AppError.conflict('That record already exists');
  return null;
}

// Express recognises an error handler by its four arguments.
export function errorHandler(error, req, res, next) {
  let appError = toAppError(error);
  if (!appError) {
    console.error(error);
    appError = new AppError(500, 'INTERNAL_ERROR', 'Something went wrong on the server');
  }
  const { status, code, message, details } = appError;
  res.status(status).json({ error: { code, message, details } });
}
