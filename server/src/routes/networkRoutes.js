import { Router } from 'express';
import * as networkController from '../controllers/networkController.js';

export const networkRoutes = Router();

networkRoutes.get('/status', networkController.status);
networkRoutes.get('/risks', networkController.risks);
