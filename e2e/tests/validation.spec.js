import { test, expect } from '../fixtures/auth.fixture.js';
import { createReadingViaApi, openAddReadingModal } from '../fixtures/reading.fixture.js';
import { getTodayDateString, shiftDate } from '../helpers/dates.js';

test.describe('Glucose validation and daily limits', () => {
  test('accepts boundary values 40, 41, 599, 600 and rejects invalid values', async ({
    page,
    freshUser: _freshUser,
  }) => {
    await page.goto('/dashboard');
    await openAddReadingModal(page, 'Morning (fasting)');

    const input = page.getByLabel(/glucose value/i);
    const saveBtn = page.getByRole('button', { name: /save reading/i });

    // Empty value
    await saveBtn.click();
    await expect(page.getByText('Please enter a glucose value.')).toBeVisible();

    // Invalid numeric/range values
    for (const badVal of ['0', '39', '601', '-10', '125.5', 'abc']) {
      await input.fill(badVal);
      await saveBtn.click();
      await expect(
        page.getByText('Value must be a whole number between 40 and 600 mg/dl.')
      ).toBeVisible();
      // Preserves entered input after failure
      await expect(input).toHaveValue(badVal);
    }

    // Correct to boundary 40 -> accepted and clears error
    await input.fill('40');
    await saveBtn.click();
    await expect(page.getByText('1 of 4 recorded')).toBeVisible();

    // 41, 599, 600 accepted via remaining slots
    await openAddReadingModal(page, 'After breakfast');
    await page.getByLabel(/glucose value/i).fill('41');
    await page.getByRole('button', { name: /save reading/i }).click();
    await expect(page.getByText('2 of 4 recorded')).toBeVisible();

    await openAddReadingModal(page, 'After lunch');
    await page.getByLabel(/glucose value/i).fill('599');
    await page.getByRole('button', { name: /save reading/i }).click();
    await expect(page.getByText('3 of 4 recorded')).toBeVisible();

    await openAddReadingModal(page, 'After dinner');
    await page.getByLabel(/glucose value/i).fill('600');
    await page.getByRole('button', { name: /save reading/i }).click();
    await expect(page.getByText('4 of 4 recorded')).toBeVisible();
  });

  test('enforces future date rejection, duplicate slot, daily limit, and edit conflicts', async ({
    page,
    freshUser: _freshUser,
  }) => {
    const today = getTodayDateString();
    const tomorrow = shiftDate(today, 1);

    await page.goto('/dashboard');
    await openAddReadingModal(page, 'Morning (fasting)');
    await page.getByLabel(/reading date/i).fill(tomorrow);
    await page.getByLabel(/glucose value/i).fill('110');
    await page.getByRole('button', { name: /save reading/i }).click();
    await expect(page.getByText('Date cannot be in the future.')).toBeVisible();
    await page.getByRole('button', { name: /cancel/i }).click();

    // Create 3 readings via API
    await createReadingViaApi(page, { readingDate: today, slot: 'MORNING_FASTING', value: 95 });
    await createReadingViaApi(page, { readingDate: today, slot: 'AFTER_BREAKFAST', value: 140 });
    await createReadingViaApi(page, { readingDate: today, slot: 'AFTER_LUNCH', value: 135 });

    // Server-side duplicate slot check
    const dupRes = await page.request.post('/api/readings', {
      data: { readingDate: today, slot: 'AFTER_LUNCH', value: 150 },
    });
    expect(dupRes.status()).toBe(409);
    const dupBody = await dupRes.json();
    expect(dupBody.error.message).toBe('You already have an After lunch reading for this date.');

    // Create 4th reading
    await createReadingViaApi(page, { readingDate: today, slot: 'AFTER_DINNER', value: 145 });

    await page.reload();
    await expect(page.getByText('4 of 4 recorded')).toBeVisible();

    // 5th reading via UI shows daily limit message
    await page.getByRole('button', { name: /^add reading$/i }).click();
    await page.getByLabel(/glucose value/i).fill('120');
    await page.getByRole('button', { name: /save reading/i }).click();
    await expect(page.getByText('You can add only 4 readings per day.')).toBeVisible();
    await page.getByRole('button', { name: /cancel/i }).click();

    // Editing into an occupied slot is rejected by backend
    await page.getByRole('button', { name: /edit morning \(fasting\) reading/i }).click();
    await page.getByLabel(/time slot/i).selectOption('AFTER_LUNCH');
    await page.getByRole('button', { name: /save changes/i }).click();
    await expect(
      page.getByText('You already have an After lunch reading for this date.')
    ).toBeVisible();
    await page.getByRole('button', { name: /cancel/i }).click();
  });
});
