import { test, expect } from '../fixtures/auth.fixture.js';
import { openAddReadingModal } from '../fixtures/reading.fixture.js';
import { getTodayDateString, shiftDate } from '../helpers/dates.js';

test.describe('Reading management lifecycle', () => {
  test('progresses 0 to 4, edits, cancels edit/delete, deletes, reuses slot, and persists', async ({
    page,
    freshUser: _freshUser,
  }) => {
    const today = getTodayDateString();
    const yesterday = shiftDate(today, -1);

    await page.goto('/dashboard');
    await expect(page.getByText('0 of 4 recorded')).toBeVisible();

    // 1. Morning fasting
    await openAddReadingModal(page, 'Morning (fasting)');
    await page.getByLabel(/glucose value/i).fill('95');
    await page.getByRole('button', { name: /save reading/i }).click();
    await expect(page.getByText('1 of 4 recorded')).toBeVisible();

    // 2. After breakfast
    await openAddReadingModal(page, 'After breakfast');
    await page.getByLabel(/glucose value/i).fill('145');
    await page.getByRole('button', { name: /save reading/i }).click();
    await expect(page.getByText('2 of 4 recorded')).toBeVisible();

    // 3. After lunch
    await openAddReadingModal(page, 'After lunch');
    await page.getByLabel(/glucose value/i).fill('130');
    await page.getByRole('button', { name: /save reading/i }).click();
    await expect(page.getByText('3 of 4 recorded')).toBeVisible();

    // 4. After dinner
    await openAddReadingModal(page, 'After dinner');
    await page.getByLabel(/glucose value/i).fill('155');
    await page.getByRole('button', { name: /save reading/i }).click();
    await expect(page.getByText('4 of 4 recorded')).toBeVisible();

    // Verify summary stats after all 4 (95, 145, 130, 155 -> avg 131.3)
    const summary = page.getByLabel('Daily summary');
    await expect(summary.getByText('155')).toBeVisible();
    await expect(summary.getByText('95')).toBeVisible();
    await expect(summary.getByText('131.3')).toBeVisible();

    // Refresh persistence
    await page.reload();
    await expect(page.getByText('4 of 4 recorded')).toBeVisible();

    // Cancel edit does not modify value
    await page.getByRole('button', { name: /edit morning \(fasting\) reading/i }).click();
    await page.getByLabel(/glucose value/i).fill('111');
    await page.getByRole('button', { name: /cancel/i }).click();
    await expect(summary.getByText('111', { exact: true })).toHaveCount(0);
    await expect(summary.getByText('95', { exact: true })).toBeVisible();

    // Edit value
    await page.getByRole('button', { name: /edit morning \(fasting\) reading/i }).click();
    await page.getByLabel(/glucose value/i).fill('100');
    await page.getByRole('button', { name: /save changes/i }).click();
    await expect(summary.getByText('100')).toBeVisible();

    // Cancel delete keeps reading
    await page.getByRole('button', { name: /delete after dinner reading/i }).click();
    await page.getByRole('button', { name: /cancel/i }).click();
    await expect(page.getByText('4 of 4 recorded')).toBeVisible();

    // Confirm delete reduces count
    await page.getByRole('button', { name: /delete after dinner reading/i }).click();
    await page.getByRole('button', { name: /^delete$/i }).click();
    await expect(page.getByText('3 of 4 recorded')).toBeVisible();

    // Reuse deleted slot
    await openAddReadingModal(page, 'After dinner');
    await page.getByLabel(/glucose value/i).fill('148');
    await page.getByRole('button', { name: /save reading/i }).click();
    await expect(page.getByText('4 of 4 recorded')).toBeVisible();

    // Move reading to yesterday
    await page.getByRole('button', { name: /edit after dinner reading/i }).click();
    await page.getByLabel(/reading date/i).fill(yesterday);
    await page.getByRole('button', { name: /save changes/i }).click();
    await expect(page.getByText('3 of 4 recorded')).toBeVisible();

    // Navigate to previous day and verify moved reading appears
    await page.getByRole('button', { name: /previous day/i }).click();
    await expect(page.getByText('1 of 4 recorded')).toBeVisible();
    await expect(summary.getByText('148.0', { exact: true })).toBeVisible();
  });

  test('double-clicking save does not create duplicate readings', async ({
    page,
    freshUser: _freshUser,
  }) => {
    await page.goto('/dashboard');
    await openAddReadingModal(page, 'Morning (fasting)');
    await page.getByLabel(/glucose value/i).fill('102');

    const saveBtn = page.getByRole('button', { name: /save reading/i });
    await saveBtn.dblclick();

    await expect(page.getByText('1 of 4 recorded')).toBeVisible();

    const listRes = await page.request.get('/api/readings');
    const body = await listRes.json();
    expect(body.pagination.total).toBe(1);
  });
});
