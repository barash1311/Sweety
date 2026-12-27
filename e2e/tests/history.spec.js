import { test, expect } from '../fixtures/auth.fixture.js';
import { createReadingViaApi } from '../fixtures/reading.fixture.js';

test.describe('Reading history pagination and filtering', () => {
  test('paginates, filters by date range, resets filters, and edits from history', async ({
    page,
    freshUser: _freshUser,
  }) => {
    // Seed 22 readings across 11 days so pagination spans 2 pages (limit 20)
    for (let day = 1; day <= 11; day += 1) {
      const dateStr = `2026-10-${String(day).padStart(2, '0')}`;
      await createReadingViaApi(page, {
        readingDate: dateStr,
        slot: 'MORNING_FASTING',
        value: 90 + day,
      });
      await createReadingViaApi(page, {
        readingDate: dateStr,
        slot: 'AFTER_LUNCH',
        value: 130 + day,
      });
    }

    await page.goto('/history');
    await expect(page.getByText(/Showing page 1 of 2 \(22 total\)/i)).toBeVisible();

    // Go to page 2
    await page.getByRole('button', { name: /^next$/i }).click();
    await expect(page.getByText(/Showing page 2 of 2 \(22 total\)/i)).toBeVisible();

    // Back to page 1
    await page.getByRole('button', { name: /^previous$/i }).click();
    await expect(page.getByText(/Showing page 1 of 2/i)).toBeVisible();

    // Filter to a single date
    await page.getByLabel(/from date/i).fill('2026-10-05');
    await page.getByLabel(/to date/i).fill('2026-10-05');
    await expect(page.getByText(/Showing page 1 of 1 \(2 total\)/i)).toBeVisible();

    // Edit reading from history
    await page.getByRole('button', { name: /edit morning \(fasting\) reading on 2026-10-05/i }).click();
    await page.getByLabel(/glucose value/i).fill('108');
    await page.getByRole('button', { name: /save changes/i }).click();
    await expect(page.getByRole('cell', { name: '108 mg/dL' })).toBeVisible();

    // Empty filtered range
    await page.getByLabel(/from date/i).fill('2025-01-01');
    await page.getByLabel(/to date/i).fill('2025-01-02');
    await expect(page.getByText(/no readings match these dates/i)).toBeVisible();

    // Clear filters restores full list
    await page.getByRole('button', { name: /clear filters/i }).first().click();
    await expect(page.getByText(/Showing page 1 of 2 \(22 total\)/i)).toBeVisible();
  });
});
