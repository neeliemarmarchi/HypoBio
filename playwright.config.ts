import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.ts',
  timeout: 40000,
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:5184',
    channel: process.env.PW_CHANNEL,
    viewport: { width: 1440, height: 950 },
  },
  webServer: {
    command: 'npm run dev -- --port 5184 --strictPort',
    url: 'http://127.0.0.1:5184',
    reuseExistingServer: true,
  },
})
