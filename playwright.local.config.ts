import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './playwright-local',
  retries: 0,
  workers: 1,
  timeout: 45000,
  reporter: 'list',
  webServer: {
    command: 'pnpm run preview',
    url: 'https://localhost:3005',
    ignoreHTTPSErrors: true,
    reuseExistingServer: false
  },
  use: {
    baseURL: 'https://localhost:3005',
    ignoreHTTPSErrors: true,
    serviceWorkers: 'block',
    // Synthetic keys are supplied in memory; avoid traces, videos or screenshots.
    trace: 'off',
    screenshot: 'off',
    video: 'off',
    launchOptions: {
      ...(process.env.CHROME_PATH
        ? { executablePath: process.env.CHROME_PATH }
        : {}),
      args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost']
    }
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
});
