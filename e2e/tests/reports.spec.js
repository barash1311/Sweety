import { test, expect } from '../fixtures/auth.fixture.js';
import { createReadingViaApi } from '../fixtures/reading.fixture.js';

test.describe('Report accuracy and calendar boundaries', () => {
  test('calculates daily, MTD (excluding later dates), and previous month independently', async ({
    page,
    freshUser: _freshUser,
  }) => {
    // Previous calendar month (September 2026)
    await createReadingViaApi(page, {
      readingDate: '2026-09-01',
      slot: 'MORNING_FASTING',
      value: 90,
    });
    await createReadingViaApi(page, {
      readingDate: '2026-09-30',
      slot: 'AFTER_DINNER',
      value: 150,
    });

    // Two months earlier (August 2026) — must NOT affect September or October
    await createReadingViaApi(page, {
      readingDate: '2026-08-15',
      slot: 'AFTER_LUNCH',
      value: 300,
    });

    // Earlier date in October 2026: 1 reading of 100
    await createReadingViaApi(page, {
      readingDate: '2026-10-01',
      slot: 'MORNING_FASTING',
      value: 100,
    });

    // Reference date (2026-10-15): 95, 145, 130, 155 -> sum 525 -> avg 131.25 -> 131.3
    await createReadingViaApi(page, {
      readingDate: '2026-10-15',
      slot: 'MORNING_FASTING',
      value: 95,
    });
    await createReadingViaApi(page, {
      readingDate: '2026-10-15',
      slot: 'AFTER_BREAKFAST',
      value: 145,
    });
    await createReadingViaApi(page, {
      readingDate: '2026-10-15',
      slot: 'AFTER_LUNCH',
      value: 130,
    });
    await createReadingViaApi(page, {
      readingDate: '2026-10-15',
      slot: 'AFTER_DINNER',
      value: 155,
    });

    // Later reading in October 2026 (must NOT appear in MTD ending 2026-10-15)
    await createReadingViaApi(page, {
      readingDate: '2026-10-20',
      slot: 'AFTER_LUNCH',
      value: 250,
    });

    await page.goto('/reports');
    await page.getByLabel(/reference date/i).fill('2026-10-15');

    // Daily card: 95, 130, 145, 155 -> highest 155, lowest 95, avg 131.3, count 4
    const dailyCard = page.getByRole('heading', { name: 'Daily report' }).locator('../..');
    await expect(dailyCard.getByText('131.3')).toBeVisible();
    await expect(dailyCard.getByText('155')).toBeVisible();
    await expect(dailyCard.getByText('95')).toBeVisible();

    // MTD across individual readings: (100 + 95 + 145 + 130 + 155) / 5 = 625 / 5 = 125.0
    const mtdCard = page.getByRole('heading', { name: 'Month-to-date report' }).locator('../..');
    await expect(mtdCard.getByText('125.0')).toBeVisible();

    // Previous month (September 2026): (90 + 150) / 2 = 120.0
    const prevCard = page.getByRole('heading', { name: 'Previous month report' }).locator('../..');
    await expect(prevCard.getByText('120.0')).toBeVisible();

    // Switch monthly trend chart to October 2026 (from default current month December 2026)
    await page.getByRole('button', { name: /previous month/i }).click();
    await page.getByRole('button', { name: /previous month/i }).click();
    await expect(page.getByText('October 2026').first()).toBeVisible();
    await expect(page.locator('.recharts-wrapper').first()).toBeVisible();
  });

  test('shows empty states and handles Jan->Dec and leap-year Feb boundaries', async ({
    page,
    freshUser: _freshUser,
  }) => {
    await createReadingViaApi(page, {
      readingDate: '2025-12-31',
      slot: 'AFTER_DINNER',
      value: 140,
    });
    await createReadingViaApi(page, {
      readingDate: '2024-02-29',
      slot: 'MORNING_FASTING',
      value: 88,
    });

    await page.goto('/reports');

    // Jan 2026 -> previous month must be Dec 2025 (140.0)
    await page.getByLabel(/reference date/i).fill('2026-01-10');
    await expect(page.getByText('1 Dec 2025 – 31 Dec 2025')).toBeVisible();
    await expect(page.getByText('140.0')).toBeVisible();
    await expect(page.getByText('No readings recorded').first()).toBeVisible();

    // Mar 2024 -> previous month must be leap-year Feb 2024 (88.0)
    await page.getByLabel(/reference date/i).fill('2024-03-05');
    await expect(page.getByText('1 Feb 2024 – 29 Feb 2024')).toBeVisible();
    await expect(page.getByText('88.0')).toBeVisible();
  });
});
