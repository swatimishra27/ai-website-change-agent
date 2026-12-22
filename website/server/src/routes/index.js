import { Router } from 'express';
import contactRoutes from './contact.routes.js';
import healthRoutes from './health.routes.js';
import newsletterRoutes from './newsletter.routes.js';

const router = Router();
router.use('/health', healthRoutes);
router.use('/contact', contactRoutes);
router.use('/newsletter', newsletterRoutes);
export default router;
