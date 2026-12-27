import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';

const BASE_URL = process.env.DEMO_BASE_URL || 'http://localhost:5173';
const OUTPUT_MP4 = path.resolve(process.env.DEMO_OUTPUT || 'Sweety_Product_Demo.mp4');
const CACHED_CHROME =
  process.env.PLAYWRIGHT_EXECUTABLE_PATH ||
  '/Users/barashsharma/Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';

const launchOptions = fs.existsSync(CACHED_CHROME) ? { executablePath: CACHED_CHROME } : {};

async function pause(ms) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function humanType(locator, text, delay = 85) {
  await locator.click();
  await locator.fill('');
  await locator.pressSequentially(text, { delay });
  if ((await locator.inputValue()) !== text) {
    await locator.fill(text);
  }
}

async function smoothScrollTo(page, y, steps = 12, stepDelay = 60) {
  const start = await page.evaluate(() => window.scrollY);
  for (let i = 1; i <= steps; i += 1) {
    const nextY = start + ((y - start) * i) / steps;
    await page.evaluate((pos) => window.scrollTo(0, pos), nextY);
    await pause(stepDelay);
  }
}

async function main() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sweety-demo-'));
  const browser = await chromium.launch({ headless: true, ...launchOptions });

  let rawVideoPath = null;

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      recordVideo: {
        dir: tempDir,
        size: { width: 1440, height: 900 },
      },
    });
    const page = await context.newPage();

    // 00:00–00:10 — Login page branding & form
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#login-email');
    await page.evaluate(() => document.fonts.ready);
    await pause(6000);

    // 00:10–00:22 — Patient login
    await humanType(page.locator('#login-email'), 'demo@sweety.example', 70);
    await pause(700);
    await humanType(page.locator('#login-password'), 'SweetyDemo123!', 70);
    await pause(900);
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL('**/dashboard');
    await page.waitForSelector('text=3 of 4 recorded');
    await pause(5500);

    // 00:22–00:37 — Show dashboard stats, completion & 4 slots
    await smoothScrollTo(page, 260);
    await pause(5000);
    await smoothScrollTo(page, 0);
    await pause(3000);

    // 00:37–00:55 — Validation demo first (601 rejected), then valid reading (132)
    await page.getByRole('button', { name: /add reading/i }).last().click();
    await page.waitForSelector('[role="dialog"]');
    await pause(2500);

    await humanType(page.getByLabel(/glucose value/i), '601', 110);
    await pause(800);
    await page.getByRole('button', { name: /save reading/i }).click();
    await page.waitForSelector('text=Value must be a whole number between 40 and 600 mg/dl.');
    await pause(4500);

    await humanType(page.getByLabel(/glucose value/i), '132', 110);
    await pause(1200);
    await page.getByRole('button', { name: /save reading/i }).click();
    await page.waitForSelector('text=4 of 4 recorded');
    await pause(5000);

    // 00:55–01:10 — Daily limit (5th reading attempt)
    await page.getByRole('button', { name: /^add reading$/i }).first().click();
    await page.waitForSelector('[role="dialog"]');
    await humanType(page.getByLabel(/glucose value/i), '140', 110);
    await pause(800);
    await page.getByRole('button', { name: /save reading/i }).click();
    await page.waitForSelector('text=You can add only 4 readings per day.');
    await pause(4500);
    await page.getByRole('button', { name: /cancel/i }).click();
    await pause(1500);

    // 01:10–01:25 — Edit reading 132 -> 138, then delete to restore demo state
    await page.getByRole('button', { name: /edit after dinner reading/i }).click();
    await page.waitForSelector('[role="dialog"]');
    await pause(1500);
    await humanType(page.getByLabel(/glucose value/i), '138', 120);
    await pause(1000);
    await page.getByRole('button', { name: /save changes/i }).click();
    await page.waitForSelector('text=138');
    await pause(4000);

    await page.getByRole('button', { name: /delete after dinner reading/i }).click();
    await page.waitForSelector('[role="dialog"]');
    await pause(1800);
    await page.getByRole('button', { name: /^delete$/i }).click();
    await page.waitForSelector('text=3 of 4 recorded');
    await pause(3500);

    // 01:25–01:40 — Reading history & pagination
    await page.getByRole('link', { name: /reading history/i }).click();
    await page.waitForURL('**/history');
    await page.waitForSelector('table');
    await pause(3500);
    await smoothScrollTo(page, 600);
    await pause(2500);
    await page.getByRole('button', { name: /^next$/i }).click();
    await page.waitForSelector('text=/Showing page 2/i');
    await pause(3500);
    await smoothScrollTo(page, 0);
    await pause(1500);

    // 01:40–02:02 — Reports & monthly trends chart + hover tooltip
    await page.getByRole('link', { name: /^reports$/i }).click();
    await page.waitForURL('**/reports');
    await page.waitForSelector('text=Previous month report');
    await pause(4500);
    await smoothScrollTo(page, 420);
    await pause(4500);

    const chart = page.locator('.recharts-wrapper').first();
    const box = await chart.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.4, { steps: 20 });
      await pause(3000);
      await page.mouse.move(box.x + box.width * 0.65, box.y + box.height * 0.35, { steps: 20 });
      await pause(3000);
    }

    // Previous month chart switch
    await page.getByRole('button', { name: /previous month/i }).click();
    await pause(4500);

    // 02:02–02:14 — Logout & Doctor login
    await page.getByRole('button', { name: /log out/i }).click();
    await page.waitForURL('**/login');
    await pause(2000);
    await humanType(page.locator('#login-email'), 'doctor@sweety.example', 70);
    await pause(600);
    await humanType(page.locator('#login-password'), 'SweetyDoctor123!', 70);
    await pause(800);
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL('**/doctor');
    await page.waitForSelector('text=Demo User');
    await pause(5000);

    // 02:14–02:30 — Doctor opens assigned patient report (read-only)
    await page.getByRole('link', { name: /view reports/i }).first().click();
    await page.waitForSelector('text=/read-only view/i');
    await page.waitForSelector('.recharts-wrapper');
    await pause(4500);
    await smoothScrollTo(page, 400);
    await pause(5000);

    // Back to clean overview
    await smoothScrollTo(page, 0);
    await pause(3000);

    const video = page.video();
    await context.close();
    rawVideoPath = await video.path();
  } finally {
    await browser.close();
  }

  console.log(`Raw WebM recorded: ${rawVideoPath}`);
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      rawVideoPath,
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      '22',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      OUTPUT_MP4,
    ],
    { stdio: 'inherit' }
  );

  fs.rmSync(tempDir, { recursive: true, force: true });
  console.log(`Exported MP4: ${OUTPUT_MP4}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
