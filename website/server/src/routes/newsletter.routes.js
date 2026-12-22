import { Router } from 'express';
import { subscribe } from '../controllers/newsletter.controller.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { config } from '../config/index.js';

const router = Router();
router.post('/', createRateLimiter(config.rateLimit), subscribe);
export default router;
