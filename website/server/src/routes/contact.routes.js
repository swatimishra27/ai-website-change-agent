import { Router } from 'express';
import { createMessage } from '../controllers/contact.controller.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { config } from '../config/index.js';

const router = Router();
router.post('/', createRateLimiter(config.rateLimit), createMessage);
export default router;
