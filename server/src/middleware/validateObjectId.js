import { AppError } from '../utils/AppError.js';
import { isObjectId } from '../utils/isObjectId.js';

export function validateObjectId(req, res, next) {
  if (!isObjectId(req.params.id)) {
    return next(AppError.validation([{ field: 'id', message: 'must be a valid id' }]));
  }
  next();
}
