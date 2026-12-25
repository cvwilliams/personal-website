import { defineConfig, devices } from '@playwright/test';

// Visual snapshots of the built site (see tests/visual/site.spec.mjs). Run through Docker so fonts and
// rendering match CI: `make visual` (compare) and `make visual-update` (rewrite the baselines).
// Build first: the tests serve dist/ with `astro preview`.
export default defineConfig({
  testDir: 'tests/visual',
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}{ext}',
  fullyParallel: true,
  workers: 2,
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      // Absorbs anti-aliasing noise, not layout changes.
      maxDiffPixelRatio: 0.002,
    },
  },
  use: {
    baseURL: 'http://127.0.0.1:4322',
    ...devices['Desktop Chrome'],
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  },
  webServer: {
    command: 'bun run preview --host 127.0.0.1 --port 4322 --ignore-lock',
    url: 'http://127.0.0.1:4322',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
