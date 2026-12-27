import { sendSuccess } from '../utils/response.js';
import { uuidSchema } from '../validations/readingValidation.js';
import { reportQuerySchema, trendsQuerySchema } from '../validations/reportValidation.js';
import {
  getAssignedPatientReports,
  getAssignedPatientTrends,
  listAssignedPatients,
} from '../services/doctorService.js';

export async function listPatients(req, res, next) {
  try {
    const patients = await listAssignedPatients(req.user.id);
    return sendSuccess(res, { patients }, 200);
  } catch (err) {
    return next(err);
  }
}

export async function getPatientReports(req, res, next) {
  try {
    const patientId = uuidSchema.parse(req.params.patientId);
    const { date } = reportQuerySchema.parse(req.query);
    const data = await getAssignedPatientReports(req.user.id, patientId, date);
    return sendSuccess(res, data, 200);
  } catch (err) {
    return next(err);
  }
}

export async function getPatientTrends(req, res, next) {
  try {
    const patientId = uuidSchema.parse(req.params.patientId);
    const { month } = trendsQuerySchema.parse(req.query);
    const data = await getAssignedPatientTrends(req.user.id, patientId, month);
    return sendSuccess(res, data, 200);
  } catch (err) {
    return next(err);
  }
}
