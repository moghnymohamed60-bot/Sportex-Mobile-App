import { defineConfig, devices } from '@playwright/test';

/**
 * The 10 workflows of the brief, in the app and the staff console together.
 * They need the whole system with a fresh demo club: `docker compose up`, then `pnpm e2e`.
 */
export default defineConfig({
  testDir: 'tests',
  // The tests share one demo club.
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...devices['Desktop Chrome'],
    locale: 'en-GB',
    timezoneId: 'Africa/Cairo',
    actionTimeout: 15_000,
    screenshot: 'only-on-failure',
    trace: 'off',
  },
});
