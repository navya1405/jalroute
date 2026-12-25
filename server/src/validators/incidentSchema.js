import { INCIDENT_STATUSES, TARGET_TYPES } from '../models/Incident.js';
import { AppError } from '../utils/AppError.js';
import { isObjectId } from '../utils/isObjectId.js';
import { oneOf, text } from './rules.js';

export const incidentSchema = {
  targetType: { required: true, ...oneOf(TARGET_TYPES) },
  targetId: { required: true, check: isObjectId, message: 'must be a valid id' },
  description: { required: true, ...text },
};

// The list filter is optional, but a misspelt value must not silently match nothing.
export function validateStatusQuery(req, res, next) {
  const { status } = req.query;
  if (status !== undefined && !INCIDENT_STATUSES.includes(status)) {
    const message = `must be one of: ${INCIDENT_STATUSES.join(', ')}`;
    return next(AppError.validation([{ field: 'status', message }]));
  }
  next();
}
