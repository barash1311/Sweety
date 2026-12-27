import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  getClearAuthCookieOptions,
} from '../utils/auth.js';
import { sendSuccess } from '../utils/response.js';
import { loginSchema, registerSchema } from '../validations/authValidation.js';
import { getUserById, loginUser, registerUser } from '../services/authService.js';

export async function register(req, res, next) {
  try {
    const input = registerSchema.parse(req.body);
    const { user, token } = await registerUser(input);
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
    return sendSuccess(res, { user }, 201);
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const input = loginSchema.parse(req.body);
    const { user, token } = await loginUser(input);
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
    return sendSuccess(res, { user }, 200);
  } catch (err) {
    return next(err);
  }
}

export async function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, getClearAuthCookieOptions());
  return sendSuccess(res, { message: 'Logged out successfully.' }, 200);
}

export async function me(req, res, next) {
  try {
    const user = await getUserById(req.user.id);
    return sendSuccess(res, { user }, 200);
  } catch (err) {
    return next(err);
  }
}
