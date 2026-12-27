import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';
import { sendError } from '../utils/response.js';

export function notFoundHandler(_req, res) {
  return sendError(res, 404, 'ROUTE_NOT_FOUND', 'The requested endpoint does not exist.');
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.code, err.message, err.details);
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    return sendError(
      res,
      400,
      'VALIDATION_ERROR',
      firstIssue ? firstIssue.message : 'Invalid request input.'
    );
  }

  if (err?.type === 'entity.parse.failed') {
    return sendError(res, 400, 'INVALID_JSON', 'Request body must be valid JSON.');
  }

  if (err?.message === 'Not allowed by CORS') {
    return sendError(res, 403, 'ORIGIN_NOT_ALLOWED', 'Request origin is not allowed.');
  }

  // Known Prisma error codes mapped without exposing internal details
  if (err?.code === 'P2002') {
    return sendError(res, 409, 'UNIQUE_CONSTRAINT', 'A record with these details already exists.');
  }

  if (err?.code === 'P2025') {
    return sendError(res, 404, 'NOT_FOUND', 'The requested record was not found.');
  }

  if (err?.code === 'P2003') {
    return sendError(res, 400, 'INVALID_REFERENCE', 'Referenced record does not exist.');
  }

  if (err?.code === 'P2004' || err?.message?.includes('readings_value_check')) {
    return sendError(
      res,
      400,
      'INVALID_GLUCOSE_VALUE',
      'Value must be a whole number between 40 and 600 mg/dl.'
    );
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('[error]', err?.name || 'Error', err?.code || '');
  }

  return sendError(res, 500, 'INTERNAL_SERVER_ERROR', 'An unexpected error occurred.');
}
