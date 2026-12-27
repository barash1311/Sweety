import request from 'supertest';

export async function registerAndGetCookie(app, overrides = {}) {
  const userData = {
    name: 'Test Patient',
    email: 'patient@example.com',
    password: 'StrongPassword123',
    ...overrides,
  };

  const res = await request(app).post('/api/auth/register').send(userData);
  const cookies = res.headers['set-cookie'] || [];
  return { res, cookies, user: res.body?.data?.user };
}
