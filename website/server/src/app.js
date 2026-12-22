import express from 'express';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { config } from './config/index.js';
import routes from './routes/index.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '10kb' }));
  app.use('/api', routes);
  app.use(notFound);

  // Production: serve the built React client.
  if (existsSync(config.clientDist)) {
    app.use(express.static(config.clientDist));
    app.get('*', (_req, res) => res.sendFile(join(config.clientDist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
