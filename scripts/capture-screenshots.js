import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const BASE_URL = process.env.DEMO_BASE_URL || 'http://localhost:5173';
const SHOTS_DIR = path.resolve('docs/screenshots');
const CACHED_CHROME =
  process.env.PLAYWRIGHT_EXECUTABLE_PATH ||
  '/Users/barashsharma/Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';

const launchOptions = fs.existsSync(CACHED_CHROME) ? { executablePath: CACHED_CHROME } : {};

async function main() {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  for (const file of fs.readdirSync(SHOTS_DIR)) {
    if (file.endsWith('.png')) fs.unlinkSync(path.join(SHOTS_DIR, file));
  }

  const browser = await chromium.launch({ headless: true, ...launchOptions });

  try {
    // Desktop 1440 x 900
    const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await desktop.newPage();

    // 01 Login
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#login-email');
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(SHOTS_DIR, '01-login.png'), fullPage: true });

    // 02 Registration
    await page.getByRole('link', { name: /create an account/i }).click();
    await page.waitForURL('**/register');
    await page.waitForSelector('#register-name');
    await page.screenshot({ path: path.join(SHOTS_DIR, '02-registration.png'), fullPage: true });

    // Log in as demo patient
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
    await page.locator('#login-email').fill('demo@sweety.example');
    await page.locator('#login-password').fill('SweetyDemo123!');
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL('**/dashboard');
    await page.waitForSelector('text=3 of 4 recorded');
    await page.waitForTimeout(800);

    // 03 Patient dashboard
    await page.screenshot({
      path: path.join(SHOTS_DIR, '03-patient-dashboard.png'),
      fullPage: true,
    });

    // 04 Add reading modal
    await page.getByRole('button', { name: /add reading/i }).last().click();
    await page.waitForSelector('[role="dialog"]');
    await page.screenshot({ path: path.join(SHOTS_DIR, '04-add-reading.png') });

    // 05 Validation error
    await page.getByLabel(/glucose value/i).fill('601');
    await page.getByRole('button', { name: /save reading/i }).click();
    await page.waitForSelector('text=Value must be a whole number between 40 and 600 mg/dl.');
    await page.screenshot({ path: path.join(SHOTS_DIR, '05-validation-error.png') });
    await page.getByRole('button', { name: /cancel/i }).click();

    // 06 Reading history
    await page.getByRole('link', { name: /reading history/i }).click();
    await page.waitForURL('**/history');
    await page.waitForSelector('table');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOTS_DIR, '06-reading-history.png'), fullPage: true });

    // 07 Reports
    await page.getByRole('link', { name: /^reports$/i }).click();
    await page.waitForURL('**/reports');
    await page.waitForSelector('text=Previous month report');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SHOTS_DIR, '07-reports.png'), fullPage: true });

    // 08 Monthly trends chart
    const chartCard = page
      .locator('h2', { hasText: 'Monthly glucose trends' })
      .locator('..')
      .locator('..')
      .locator('..');
    await chartCard.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await chartCard.screenshot({ path: path.join(SHOTS_DIR, '08-monthly-trends.png') });

    // Log out and log in as doctor
    await page.getByRole('button', { name: /log out/i }).click();
    await page.waitForURL('**/login');
    await page.locator('#login-email').fill('doctor@sweety.example');
    await page.locator('#login-password').fill('SweetyDoctor123!');
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL('**/doctor');
    await page.waitForSelector('text=Demo User');
    await page.waitForTimeout(400);

    // 09 Doctor dashboard
    await page.screenshot({
      path: path.join(SHOTS_DIR, '09-doctor-dashboard.png'),
      fullPage: true,
    });

    // 10 Doctor patient report
    await page.getByRole('link', { name: /view reports/i }).first().click();
    await page.waitForSelector('text=/read-only view/i');
    await page.waitForSelector('.recharts-wrapper');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(800);
    await page.screenshot({
      path: path.join(SHOTS_DIR, '10-doctor-patient-report.png'),
      fullPage: true,
    });

    await desktop.close();

    // Mobile 390 x 844
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mPage = await mobile.newPage();
    await mPage.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
    await mPage.locator('#login-email').fill('demo@sweety.example');
    await mPage.locator('#login-password').fill('SweetyDemo123!');
    await mPage.getByRole('button', { name: /sign in/i }).click();
    await mPage.waitForURL('**/dashboard');
    await mPage.waitForSelector('text=3 of 4 recorded');
    await mPage.waitForTimeout(800);

    // 11 Mobile dashboard
    await mPage.screenshot({
      path: path.join(SHOTS_DIR, '11-mobile-dashboard.png'),
      fullPage: true,
    });

    // 12 Mobile reports
    await mPage.goto(`${BASE_URL}/reports`, { waitUntil: 'domcontentloaded' });
    await mPage.waitForSelector('text=Previous month report');
    await mPage.waitForTimeout(800);
    await mPage.screenshot({
      path: path.join(SHOTS_DIR, '12-mobile-reports.png'),
      fullPage: true,
    });

    await mobile.close();
    console.log('Captured all 12 screenshots in docs/screenshots/.');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
