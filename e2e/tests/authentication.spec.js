import { test, expect } from '@playwright/test';
import { buildUniqueUser } from '../helpers/users.js';
import { clearUserByEmail, disconnectE2EPrisma } from '../helpers/database.js';

test.describe('Authentication', () => {
  const createdEmails = [];

  test.afterAll(async () => {
    for (const email of createdEmails) {
      await clearUserByEmail(email);
    }
    await disconnectE2EPrisma();
  });

  test('redirects unauthenticated users from protected routes to login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible();

    await page.goto('/history');
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/reports');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('validates registration fields including email, password length, and confirmation', async ({
    page,
  }) => {
    await page.goto('/register');

    await page.getByLabel(/full name/i).fill('A');
    await page.getByLabel(/email address/i).fill('not-an-email');
    await page.locator('#register-password').fill('short');
    await page.locator('#register-confirm-password').fill('different');
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page.getByText(/at least 2 characters/i)).toBeVisible();
    await expect(page.getByText(/valid email address/i)).toBeVisible();
    await expect(page.getByText(/at least 8 characters/i)).toBeVisible();
    await expect(page.getByText(/passwords do not match/i)).toBeVisible();
  });

  test('registers, persists session on reload, logs out, and blocks back navigation', async ({
    page,
  }) => {
    const user = buildUniqueUser('authflow');
    createdEmails.push(user.email);

    await page.goto('/register');
    await page.getByLabel(/full name/i).fill(user.name);
    await page.getByLabel(/email address/i).fill(user.email);
    await page.locator('#register-password').fill(user.password);
    await page.locator('#register-confirm-password').fill(user.password);
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(user.name.split(' ')[0]);

    // Session persists after refresh
    await page.reload();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText(user.email)).toBeVisible();

    // Navigate to another protected route so history has a protected entry
    await page.getByRole('link', { name: /reading history/i }).click();
    await expect(page).toHaveURL(/\/history$/);

    // Logout clears session and browser back does not show private data
    await page.getByRole('button', { name: /log out/i }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goBack();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText(user.email)).toHaveCount(0);
  });

  test('rejects duplicate email registration, wrong password, and unknown email', async ({
    page,
  }) => {
    const user = buildUniqueUser('dupcheck');
    createdEmails.push(user.email);

    const regRes = await page.request.post('/api/auth/register', { data: user });
    expect(regRes.status()).toBe(201);
    await page.request.post('/api/auth/logout');

    // Duplicate registration
    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Another Name');
    await page.getByLabel(/email address/i).fill(user.email.toUpperCase());
    await page.locator('#register-password').fill(user.password);
    await page.locator('#register-confirm-password').fill(user.password);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page.getByText(/already exists/i)).toBeVisible();

    // Wrong password
    await page.goto('/login');
    await page.locator('#login-email').fill(user.email);
    await page.locator('#login-password').fill('WrongPassword999');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText(/invalid email or password/i)).toBeVisible();

    // Unknown email
    await page.locator('#login-email').fill('nobody@example.com');
    await page.locator('#login-password').fill('WrongPassword999');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText(/invalid email or password/i)).toBeVisible();

    // Recovery: valid login succeeds
    await page.locator('#login-email').fill(user.email);
    await page.locator('#login-password').fill(user.password);
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test('switches accounts cleanly without leaking prior user identity', async ({ page }) => {
    const userA = buildUniqueUser('alice');
    const userB = buildUniqueUser('bob');
    createdEmails.push(userA.email, userB.email);

    await page.request.post('/api/auth/register', { data: userA });
    await page.goto('/dashboard');
    await expect(page.getByText(userA.email)).toBeVisible();

    await page.getByRole('button', { name: /log out/i }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.request.post('/api/auth/register', { data: userB });
    await page.goto('/dashboard');
    await expect(page.getByText(userB.email)).toBeVisible();
    await expect(page.getByText(userA.email)).toHaveCount(0);
  });
});
