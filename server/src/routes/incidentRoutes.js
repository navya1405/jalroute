import { Router } from 'express';
import * as incidentController from '../controllers/incidentController.js';
import { validate } from '../middleware/validate.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { incidentSchema, validateStatusQuery } from '../validators/incidentSchema.js';

export const incidentRoutes = Router();

incidentRoutes.get('/', validateStatusQuery, incidentController.list);
incidentRoutes.get('/:id', validateObjectId, incidentController.get);
incidentRoutes.post('/', validate(incidentSchema), incidentController.create);
incidentRoutes.patch('/:id/resolve', validateObjectId, incidentController.resolve);
