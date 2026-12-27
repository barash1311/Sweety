import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { getReports, getTrends } from '../controllers/reportController.js';

const router = Router();

router.use(requireAuth);
router.get('/', getReports);
router.get('/trends', getTrends);

export default router;
