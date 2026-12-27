import { test, expect } from '@playwright/test';
import { buildUniqueUser } from '../helpers/users.js';
import { getTodayDateString } from '../helpers/dates.js';
import { clearUserByEmail, disconnectE2EPrisma } from '../helpers/database.js';

test.describe('Account data isolation', () => {
  const createdEmails = [];

  test.afterAll(async () => {
    for (const email of createdEmails) {
      await clearUserByEmail(email);
    }
    await disconnectE2EPrisma();
  });

  test('isolates dashboard, history, and reports across separate patient accounts', async ({
    browser,
  }) => {
    const today = getTodayDateString();
    const userA = buildUniqueUser('iso-a');
    const userB = buildUniqueUser('iso-b');
    createdEmails.push(userA.email, userB.email);

    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
    const pageA = await ctxA.newPage();
    const pageB = await ctxB.newPage();

    try {
      await pageA.request.post('/api/auth/register', { data: userA });
      await pageA.request.post('/api/readings', {
        data: { readingDate: today, slot: 'MORNING_FASTING', value: 117 },
      });

      await pageB.request.post('/api/auth/register', { data: userB });
      await pageB.request.post('/api/readings', {
        data: { readingDate: today, slot: 'MORNING_FASTING', value: 89 },
      });

      await pageA.goto('/dashboard');
      await expect(pageA.getByLabel('Daily summary').getByText('117.0')).toBeVisible();
      await expect(pageA.getByLabel('Daily summary').getByText('89.0')).toHaveCount(0);

      await pageB.goto('/dashboard');
      await expect(pageB.getByLabel('Daily summary').getByText('89.0')).toBeVisible();
      await expect(pageB.getByLabel('Daily summary').getByText('117.0')).toHaveCount(0);

      await pageB.goto('/history');
      await expect(pageB.getByRole('cell', { name: '89 mg/dL' })).toBeVisible();
      await expect(pageB.getByRole('cell', { name: '117 mg/dL' })).toHaveCount(0);

      await pageB.goto('/reports');
      await expect(pageB.getByText('89.0').first()).toBeVisible();
      await expect(pageB.getByText('117.0')).toHaveCount(0);
    } finally {
      await ctxA.close();
      await ctxB.close();
    }
  });
});
