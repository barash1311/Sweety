import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  TEST_DATABASE_URL: z.string().optional(),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters long'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  CLIENT_ORIGIN: z.string().min(1).default('http://localhost:5173'),
  APP_TIMEZONE: z.string().min(1).default('Asia/Kolkata'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .optional(),
});

export function validateTimezone(tz) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function loadEnv(source = process.env) {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  if (!validateTimezone(parsed.data.APP_TIMEZONE)) {
    throw new Error(`Invalid APP_TIMEZONE: ${parsed.data.APP_TIMEZONE}`);
  }

  const allowedOrigins = parsed.data.CLIENT_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const isProduction = parsed.data.NODE_ENV === 'production';
  const cookieSecure =
    parsed.data.COOKIE_SECURE !== undefined
      ? parsed.data.COOKIE_SECURE === 'true'
      : isProduction;

  return {
    ...parsed.data,
    allowedOrigins,
    isProduction,
    isTest: parsed.data.NODE_ENV === 'test',
    cookieSecure,
  };
}

let cachedEnv = null;

export function getEnv() {
  if (!cachedEnv) {
    cachedEnv = loadEnv(process.env);
  }
  return cachedEnv;
}

export function resetEnvCache() {
  cachedEnv = null;
}
