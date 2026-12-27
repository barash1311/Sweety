import { sendSuccess } from '../utils/response.js';
import { reportQuerySchema } from '../validations/reportValidation.js';
import { getReportsForDate } from '../services/reportService.js';

export async function getReports(req, res, next) {
  try {
    const { date } = reportQuerySchema.parse(req.query);
    const reports = await getReportsForDate(req.user.id, date);
    return sendSuccess(res, reports, 200);
  } catch (err) {
    return next(err);
  }
}
