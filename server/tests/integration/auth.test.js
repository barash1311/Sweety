import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { createApp } from '../../src/app.js';
import getPrisma from '../../src/config/prisma.js';
import { AUTH_COOKIE_NAME } from '../../src/utils/auth.js';
import { clearDatabase, closeTestDatabase } from '../helpers/testDb.js';

describe('Authentication API', () => {
  const app = createApp();

  beforeEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  it('registers a user, normalizes email, hashes password, and sets HTTP-only cookie', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: '  Barash Sharma  ',
      email: '  BARASH@Example.COM ',
      password: 'ExamplePassword123',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.name).toBe('Barash Sharma');
    expect(res.body.data.user.email).toBe('barash@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();

    const setCookie = res.headers['set-cookie']?.[0] || '';
    expect(setCookie).toContain(`${AUTH_COOKIE_NAME}=`);
    expect(setCookie.toLowerCase()).toContain('httponly');
    expect(setCookie.toLowerCase()).toContain('samesite=lax');

    const stored = await getPrisma().user.findUnique({
      where: { email: 'barash@example.com' },
    });
    expect(stored).not.toBeNull();
    expect(stored.passwordHash).not.toBe('ExamplePassword123');
    expect(await bcrypt.compare('ExamplePassword123', stored.passwordHash)).toBe(true);
  });

  it('rejects duplicate email registration case-insensitively', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'First User',
      email: 'dup@example.com',
      password: 'ExamplePassword123',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email: 'DUP@EXAMPLE.COM',
      password: 'AnotherPassword123',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
  });

  it('rejects invalid email and passwords exceeding bcrypt byte limit', async () => {
    const invalidEmailRes = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'not-an-email',
      password: 'ExamplePassword123',
    });
    expect(invalidEmailRes.status).toBe(400);

    const longPasswordRes = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'long@example.com',
      password: 'a'.repeat(73),
    });
    expect(longPasswordRes.status).toBe(400);
  });

  it('logs in with valid credentials and returns current user via /api/auth/me', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Barash Sharma',
      email: 'login@example.com',
      password: 'ExamplePassword123',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'LOGIN@example.com',
      password: 'ExamplePassword123',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.email).toBe('login@example.com');
    expect(loginRes.body.data.user.passwordHash).toBeUndefined();

    const cookies = loginRes.headers['set-cookie'];
    const meRes = await request(app).get('/api/auth/me').set('Cookie', cookies);

    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('login@example.com');
  });

  it('returns identical generic message for wrong password and unknown email', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Known User',
      email: 'known@example.com',
      password: 'CorrectPassword123',
    });

    const wrongPwd = await request(app).post('/api/auth/login').send({
      email: 'known@example.com',
      password: 'WrongPassword123',
    });
    const unknownEmail = await request(app).post('/api/auth/login').send({
      email: 'missing@example.com',
      password: 'WrongPassword123',
    });

    expect(wrongPwd.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPwd.body.error.message).toBe(unknownEmail.body.error.message);
  });

  it('rejects /api/auth/me with missing, invalid, or expired token', async () => {
    const missing = await request(app).get('/api/auth/me');
    expect(missing.status).toBe(401);

    const invalid = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`${AUTH_COOKIE_NAME}=not-a-valid-jwt`]);
    expect(invalid.status).toBe(401);

    const expiredToken = jwt.sign(
      { sub: '00000000-0000-0000-0000-000000000001' },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const expired = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`${AUTH_COOKIE_NAME}=${expiredToken}`]);
    expect(expired.status).toBe(401);
  });

  it('clears auth cookie on logout', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(200);
    const setCookie = res.headers['set-cookie']?.[0] || '';
    expect(setCookie).toContain(`${AUTH_COOKIE_NAME}=;`);
  });

  it('rejects state-changing requests from untrusted origins', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Origin', 'https://evil.example.com')
      .send({
        email: 'known@example.com',
        password: 'ExamplePassword123',
      });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ORIGIN_NOT_ALLOWED');
  });
});
