import 'dotenv/config';
import { resetEnvCache } from '../../src/config/env.js';

process.env.NODE_ENV = 'test';

if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}

if (!process.env.DATABASE_URL || !/test/i.test(new URL(process.env.DATABASE_URL).pathname)) {
  throw new Error(
    `Refusing to run tests against non-test database: ${process.env.DATABASE_URL || '(unset)'}. Set TEST_DATABASE_URL to a dedicated test database.`
  );
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  process.env.JWT_SECRET = 'test_only_jwt_secret_key_must_be_at_least_32_characters_long';
}

process.env.CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
process.env.APP_TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';

resetEnvCache();
