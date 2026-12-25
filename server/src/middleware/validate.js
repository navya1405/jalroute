import { AppError } from '../utils/AppError.js';

/**
 * Checks req.body against a schema of { field: { required, check, message } }.
 * `required` is a boolean or a function of the body. Fields not in the schema are rejected.
 */
export function validate(schema) {
  return (req, res, next) => {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return next(AppError.validation([], 'The request body must be a JSON object'));
    }

    const details = Object.keys(body)
      .filter((field) => !Object.hasOwn(schema, field))
      .map((field) => ({ field, message: 'is not allowed' }));

    for (const [field, rule] of Object.entries(schema)) {
      if (body[field] === undefined) {
        const required =
          typeof rule.required === 'function' ? rule.required(body) : rule.required;
        if (required) details.push({ field, message: 'is required' });
      } else if (!rule.check(body[field])) {
        details.push({ field, message: rule.message });
      }
    }

    next(details.length ? AppError.validation(details) : undefined);
  };
}
