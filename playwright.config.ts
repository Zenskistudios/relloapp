import { defineConfig, devices } from '@playwright/test'

const PORT = 4401

export default defineConfig({
  testDir: './e2e',
  testIgnore: 'connected/**',
  fullyParallel: true,
  workers: 4,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
  // Tests the built files, served as Cloudflare serves them (see wrangler.jsonc).
  // Run `npm run build` first (npm run test:e2e does both).
  webServer: {
    command: `npx wrangler dev --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
})
