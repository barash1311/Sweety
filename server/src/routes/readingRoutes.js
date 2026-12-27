import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { create, getById, list, remove, update } from '../controllers/readingController.js';

const router = Router();

router.use(requireAuth, requireRole('PATIENT'));

router.post('/', create);
router.get('/', list);
router.get('/:id', getById);
router.patch('/:id', update);
router.delete('/:id', remove);

export default router;
