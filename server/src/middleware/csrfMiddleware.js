import { getEnv } from '../config/env.js';
import { forbidden } from '../utils/errors.js';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function verifyTrustedOrigin(req, _res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  const env = getEnv();
  const origin = req.headers.origin;
  const referer = req.headers.referer;

  // Non-browser clients (e.g. curl/Supertest) without Origin/Referer headers are allowed
  if (!origin && !referer) {
    return next();
  }

  let requestOrigin = origin;
  if (!requestOrigin && referer) {
    try {
      requestOrigin = new URL(referer).origin;
    } catch {
      return next(forbidden('ORIGIN_NOT_ALLOWED', 'Request origin is not allowed.'));
    }
  }

  if (requestOrigin && env.allowedOrigins.includes(requestOrigin)) {
    return next();
  }

  return next(forbidden('ORIGIN_NOT_ALLOWED', 'Request origin is not allowed.'));
}
