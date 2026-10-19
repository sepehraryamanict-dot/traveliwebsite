import { defineConfig } from '@playwright/test';
import { appOrigin } from './tests/e2e/origin';
export default defineConfig({ testDir: './tests/e2e', globalSetup: './tests/e2e/prepare-development.ts', timeout: 60000, expect: { timeout: 15000 }, use: { baseURL: appOrigin, browserName: 'chromium', channel: process.platform === 'win32' ? 'msedge' : undefined }, workers: 1, webServer: { command: `npm run dev -- --webpack --hostname 127.0.0.1 --port ${new URL(appOrigin).port}`, url: `${appOrigin}/api/health`, reuseExistingServer: false, timeout: 120000 } });
