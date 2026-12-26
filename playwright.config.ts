import { defineConfig } from '@playwright/test';

/** Against the page as it is published, with its content security policy. */
export default defineConfig({
  testDir: 'e2e',
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://localhost:4173', locale: 'es-ES', trace: 'retain-on-failure' },
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4173', timeout: 60_000, reuseExistingServer: false },
});
