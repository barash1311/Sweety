import { AUTH_COOKIE_NAME, verifyAuthToken } from '../utils/auth.js';
import { forbidden, unauthorized } from '../utils/errors.js';
import getPrisma from '../config/prisma.js';

export async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      return next(unauthorized('UNAUTHORIZED', 'Authentication required.'));
    }

    let payload;
    try {
      payload = verifyAuthToken(token);
    } catch {
      return next(unauthorized('INVALID_TOKEN', 'Your session has expired. Please log in again.'));
    }

    if (!payload?.sub || typeof payload.sub !== 'string') {
      return next(unauthorized('INVALID_TOKEN', 'Your session is invalid. Please log in again.'));
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, email: true, role: true },
    });

    if (!user) {
      return next(unauthorized('UNAUTHORIZED', 'Authentication required.'));
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(unauthorized('UNAUTHORIZED', 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(forbidden('FORBIDDEN', 'You do not have permission to perform this action.'));
    }
    return next();
  };
}
