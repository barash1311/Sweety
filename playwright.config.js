import { defineConfig, devices } from '@playwright/test';

const E2E_API_PORT = process.env.E2E_API_PORT || '5002';
const E2E_WEB_PORT = process.env.E2E_WEB_PORT || '5174';
const E2E_BASE_URL = process.env.E2E_BASE_URL || `http://localhost:${E2E_WEB_PORT}`;
const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL || 'postgresql://barashsharma@localhost:5432/sweety_e2e_db';
const E2E_JWT_SECRET =
  process.env.E2E_JWT_SECRET || 'e2e_only_jwt_secret_key_that_is_at_least_32_characters_long';

const cachedChromium =
  process.env.PLAYWRIGHT_EXECUTABLE_PATH ||
  '/Users/barashsharma/Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';

import fs from 'node:fs';
const useCachedExecutable = !process.env.CI && fs.existsSync(cachedChromium);

export default defineConfig({
  testDir: './e2e/tests',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  timeout: 30000,
  expect: {
    timeout: 7000,
  },
  use: {
    baseURL: E2E_BASE_URL,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'on-first-retry',
    launchOptions: useCachedExecutable ? { executablePath: cachedChromium } : {},
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'mobile-chromium',
      use: {
        ...devices['Pixel 7'],
        viewport: { width: 390, height: 844 },
      },
    },
  ],
  webServer: [
    {
      command: 'node src/server.js',
      cwd: './server',
      url: `http://localhost:${E2E_API_PORT}/api/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 30000,
      env: {
        NODE_ENV: 'test',
        PORT: E2E_API_PORT,
        DATABASE_URL: E2E_DATABASE_URL,
        JWT_SECRET: E2E_JWT_SECRET,
        JWT_EXPIRES_IN: '1d',
        CLIENT_ORIGIN: E2E_BASE_URL,
        APP_TIMEZONE: 'Asia/Kolkata',
        COOKIE_SECURE: 'false',
      },
    },
    {
      command: `npx vite --port ${E2E_WEB_PORT} --strictPort`,
      cwd: './client',
      url: E2E_BASE_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 30000,
      env: {
        API_PROXY_TARGET: `http://localhost:${E2E_API_PORT}`,
      },
    },
  ],
});
