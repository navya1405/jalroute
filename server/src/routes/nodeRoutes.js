import { Router } from 'express';
import * as nodeController from '../controllers/nodeController.js';
import { validate } from '../middleware/validate.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { nodeSchema } from '../validators/nodeSchema.js';

export const nodeRoutes = Router();

nodeRoutes.get('/', nodeController.list);
nodeRoutes.post('/', validate(nodeSchema), nodeController.create);
nodeRoutes.put('/:id', validateObjectId, validate(nodeSchema), nodeController.update);
nodeRoutes.delete('/:id', validateObjectId, nodeController.remove);
