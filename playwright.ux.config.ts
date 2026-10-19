import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: './tests/e2e', testMatch: ['ux.spec.ts', 'locales.spec.ts'], timeout: 60000, expect: { timeout: 15000 }, workers: 1, use: { baseURL: 'http://127.0.0.1:3000', browserName: 'chromium', channel: process.platform === 'win32' ? 'msedge' : undefined } });
