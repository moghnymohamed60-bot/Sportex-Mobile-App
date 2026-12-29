import { defineConfig, devices } from '@playwright/test';

/** Runs against the whole system with the demo club: `docker compose up`, then `pnpm e2e`. */
export default defineConfig({
  testDir: 'e2e',
  // The tests share one demo club.
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 1440, height: 900 },
    baseURL: process.env.CONSOLE_URL ?? 'http://localhost:3001',
    locale: 'en-GB',
    // A computer in another time zone must show the club's times all the same.
    timezoneId: 'America/New_York',
    screenshot: 'only-on-failure',
    trace: 'off',
  },
});
