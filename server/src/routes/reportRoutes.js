import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { getReports } from '../controllers/reportController.js';

const router = Router();

router.use(requireAuth);
router.get('/', getReports);

export default router;
