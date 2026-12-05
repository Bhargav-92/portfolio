import { defineConfig, devices } from '@playwright/test'
const baseURL = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:4317'
export default defineConfig({
  testDir: './tests',
  timeout: 60000,
  expect: { timeout: 15000 },
  workers: 2,
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL, trace: 'retain-on-failure' },
  projects: [
    { name: 'systems', testMatch: '**/systems.spec.ts' },
    {
      name: 'desktop',
      testMatch: '**/village.spec.ts',
      use: { viewport: { width: 1366, height: 850 } },
    },
    {
      name: 'mobile',
      testMatch: '**/mobile.spec.ts',
      use: { ...devices['Pixel 7'], defaultBrowserType: 'chromium' },
    },
  ],
  webServer: {
    command: 'npm run start -- --hostname 127.0.0.1 --port 4317',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
})
