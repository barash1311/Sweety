import { expect } from '@playwright/test';

export async function createReadingViaApi(page, { readingDate, slot, value }) {
  const res = await page.request.post('/api/readings', {
    data: { readingDate, slot, value },
  });
  expect(res.status()).toBe(201);
  const body = await res.json();
  return body.data.reading;
}

export async function openAddReadingModal(page, slotLabel = null) {
  if (slotLabel) {
    const slotButton = page
      .locator('div')
      .filter({ hasText: slotLabel })
      .getByRole('button', { name: /add reading/i })
      .first();
    await slotButton.click();
  } else {
    await page.getByRole('button', { name: /^add reading$/i }).first().click();
  }
  await expect(page.getByRole('dialog')).toBeVisible();
}
