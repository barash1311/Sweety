import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';

export const AUTH_COOKIE_NAME = 'sweety_token';

const SALT_ROUNDS = 10;

export async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function signAuthToken(userId) {
  const env = getEnv();
  return jwt.sign({ sub: userId }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export function verifyAuthToken(token) {
  const env = getEnv();
  return jwt.verify(token, env.JWT_SECRET);
}

function parseMaxAgeMs(expiresIn) {
  const match = String(expiresIn).match(/^(\d+)([smhd])$/);
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const amount = Number(match[1]);
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * multipliers[match[2]];
}

export function getAuthCookieOptions() {
  const env = getEnv();
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    path: '/',
    maxAge: parseMaxAgeMs(env.JWT_EXPIRES_IN),
  };
}

export function getClearAuthCookieOptions() {
  const env = getEnv();
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    path: '/',
  };
}
