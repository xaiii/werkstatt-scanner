import { defineConfig } from '@playwright/test';

/**
 * Browser-Tests (Ende-zu-Ende): Die fertig gebaute App wird mit
 * „vite preview“ gestartet und von einem echten Chromium bedient.
 * Dabei entstehen die Screenshots in docs/screenshots.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173/',
    viewport: { width: 390, height: 844 }, // iPhone-Größe
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'de-DE',
    timezoneId: 'Europe/Berlin',
    trace: 'off',
  },
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
