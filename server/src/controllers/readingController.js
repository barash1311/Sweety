import { sendSuccess } from '../utils/response.js';
import {
  createReadingSchema,
  listReadingsQuerySchema,
  uuidSchema,
} from '../validations/readingValidation.js';
import { createReading, getReadingById, listReadings } from '../services/readingService.js';

export async function create(req, res, next) {
  try {
    const input = createReadingSchema.parse(req.body);
    const reading = await createReading(req.user.id, input);
    return sendSuccess(res, { reading }, 201);
  } catch (err) {
    return next(err);
  }
}

export async function list(req, res, next) {
  try {
    const query = listReadingsQuerySchema.parse(req.query);
    const result = await listReadings(req.user.id, query);
    return sendSuccess(res, result.data, 200, { pagination: result.pagination });
  } catch (err) {
    return next(err);
  }
}

export async function getById(req, res, next) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const reading = await getReadingById(req.user.id, id);
    return sendSuccess(res, { reading }, 200);
  } catch (err) {
    return next(err);
  }
}
