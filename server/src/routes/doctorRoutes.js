import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import {
  getPatientReports,
  getPatientTrends,
  listPatients,
} from '../controllers/doctorController.js';

const router = Router();

router.use(requireAuth, requireRole('DOCTOR'));

router.get('/patients', listPatients);
router.get('/patients/:patientId/reports', getPatientReports);
router.get('/patients/:patientId/trends', getPatientTrends);

export default router;
