import { Router } from 'express';
import * as pipeController from '../controllers/pipeController.js';
import { validate } from '../middleware/validate.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { pipeSchema } from '../validators/pipeSchema.js';

export const pipeRoutes = Router();

pipeRoutes.get('/', pipeController.list);
pipeRoutes.post('/', validate(pipeSchema), pipeController.create);
pipeRoutes.put('/:id', validateObjectId, validate(pipeSchema), pipeController.update);
pipeRoutes.delete('/:id', validateObjectId, pipeController.remove);
