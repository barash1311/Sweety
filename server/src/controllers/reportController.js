import { sendSuccess } from '../utils/response.js';
import { reportQuerySchema, trendsQuerySchema } from '../validations/reportValidation.js';
import { getMonthlyTrends, getReportsForDate } from '../services/reportService.js';

export async function getReports(req, res, next) {
  try {
    const { date } = reportQuerySchema.parse(req.query);
    const reports = await getReportsForDate(req.user.id, date);
    return sendSuccess(res, reports, 200);
  } catch (err) {
    return next(err);
  }
}

export async function getTrends(req, res, next) {
  try {
    const { month } = trendsQuerySchema.parse(req.query);
    const trends = await getMonthlyTrends(req.user.id, month);
    return sendSuccess(res, trends, 200);
  } catch (err) {
    return next(err);
  }
}
