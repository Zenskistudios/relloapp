import { defineConfig, devices } from '@playwright/test'

const PORT = 4402

/** The app talking to a server: see e2e/connected/server.mjs. */
export default defineConfig({
  testDir: './e2e/connected',
  // The tests share one database, which each of them empties first.
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: [
    {
      command: 'node e2e/connected/server.mjs',
      url: 'http://127.0.0.1:4410/ready',
      reuseExistingServer: false,
    },
    { command: `npx wrangler dev --port ${PORT}`, url: `http://localhost:${PORT}`, reuseExistingServer: false },
  ],
})
