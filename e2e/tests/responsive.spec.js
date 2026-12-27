import { test, expect } from '../fixtures/auth.fixture.js';
import { createReadingViaApi } from '../fixtures/reading.fixture.js';
import { getTodayDateString } from '../helpers/dates.js';

const VIEWPORTS = [
  { width: 375, height: 812 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
];

test.describe('Responsive layouts', () => {
  test('renders dashboard cleanly without horizontal overflow across breakpoints', async ({
    page,
    freshUser: _freshUser,
  }) => {
    const today = getTodayDateString();
    await createReadingViaApi(page, { readingDate: today, slot: 'MORNING_FASTING', value: 96 });

    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/dashboard');
    await expect(page.getByText('1 of 4 recorded')).toBeVisible();

    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(150);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(hasOverflow, `Horizontal overflow at ${vp.width}x${vp.height}`).toBe(false);
    }

    // Mobile drawer toggle at 375px
    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByRole('button', { name: /open navigation menu/i }).click();
    await expect(page.getByRole('link', { name: /reading history/i })).toBeVisible();
    await page.getByRole('link', { name: /reading history/i }).click();
    await expect(page).toHaveURL(/\/history$/);

    expect(pageErrors).toEqual([]);
  });
});
