import { defineConfig, devices } from '@playwright/test'

// E2E duman testleri. Sunucu OTOMATİK BAŞLATILMAZ:
// önce ayrı bir terminalde `pnpm dev` (veya `pnpm build && pnpm start`) çalıştırın,
// sonra `pnpm test:e2e`. Başka bir adres için: E2E_BASE_URL=https://... pnpm test:e2e
const baseURL = process.env.E2E_BASE_URL || 'http://localhost:3000'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 60_000, // dev sunucusu ilk istekte sayfayı derler
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    locale: 'tr-TR',
    timezoneId: 'Europe/Istanbul',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
