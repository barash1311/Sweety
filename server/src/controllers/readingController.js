import { sendSuccess } from '../utils/response.js';
import {
  createReadingSchema,
  listReadingsQuerySchema,
  updateReadingSchema,
  uuidSchema,
} from '../validations/readingValidation.js';
import {
  createReading,
  deleteReading,
  getReadingById,
  listReadings,
  updateReading,
} from '../services/readingService.js';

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

export async function update(req, res, next) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const input = updateReadingSchema.parse(req.body);
    const reading = await updateReading(req.user.id, id, input);
    return sendSuccess(res, { reading }, 200);
  } catch (err) {
    return next(err);
  }
}

export async function remove(req, res, next) {
  try {
    const id = uuidSchema.parse(req.params.id);
    await deleteReading(req.user.id, id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}
