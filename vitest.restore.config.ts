import { defineConfig } from 'vitest/config';
export default defineConfig({ test: {
  include: ['tests/operations/restore.test.ts'], environment: 'node', testTimeout: 180000,
  env: { APP_URL: 'http://localhost:3000', AUTH_SECRET: 'restore-test-only-secret-at-least-32-characters', NODE_ENV: 'test' },
} });
