// Central configuration (env-overridable).
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export const config = {
  port: Number(process.env.PORT) || 3001,
  dataFile: process.env.DATA_FILE || join(root, 'data', 'messages.json'),
  rateLimit: { windowMs: 60_000, max: Number(process.env.RATE_LIMIT_MAX) || 5 },
  clientDist: process.env.CLIENT_DIST || join(root, '..', 'client', 'dist'),
};
