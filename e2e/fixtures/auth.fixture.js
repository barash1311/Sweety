import { test as base, expect } from '@playwright/test';
import { buildUniqueUser } from '../helpers/users.js';
import { clearUserByEmail } from '../helpers/database.js';

export const test = base.extend({
  freshUser: async ({ page }, use) => {
    const user = buildUniqueUser('patient');
    const regRes = await page.request.post('/api/auth/register', {
      data: {
        name: user.name,
        email: user.email,
        password: user.password,
      },
    });
    expect(regRes.status()).toBe(201);
    const body = await regRes.json();
    const createdUser = { ...user, id: body.data.user.id };

    await use(createdUser);

    await clearUserByEmail(user.email);
  },
});

export { expect };
