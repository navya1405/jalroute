import express from 'express';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { incidentRoutes } from './routes/incidentRoutes.js';
import { networkRoutes } from './routes/networkRoutes.js';
import { nodeRoutes } from './routes/nodeRoutes.js';
import { pipeRoutes } from './routes/pipeRoutes.js';

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use('/api/nodes', nodeRoutes);
  app.use('/api/pipes', pipeRoutes);
  app.use('/api/network', networkRoutes);
  app.use('/api/incidents', incidentRoutes);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
