import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  // D-194: public motion is on; tests opt in to it explicitly (motion.spec).
  use: {
    baseURL: 'http://127.0.0.1:4173',
    browserName: 'chromium',
    reducedMotion: 'reduce',
  },
  webServer: {
    command: 'pnpm d1:seed && pnpm preview --host 0.0.0.0 --port 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
})
