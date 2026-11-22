import { defineConfig } from 'vitest/config';
export default defineConfig({ test: {
  // Files share one database and global ranking scopes: prevent cross-fixture writes.
  // Explicit concurrency inside individual tests remains enabled.
  maxWorkers: 1,
  include: ['tests/integration/**/*.test.ts'], environment: 'node',
  globalSetup: ['./tests/integration/setup.ts'], testTimeout: 30000,
  setupFiles: ['./tests/integration/environment.ts'],
  env: { DATABASE_URL: 'postgresql://traveli:traveli-test-only@127.0.0.1:54329/traveli_test', APP_URL: 'http://localhost:3000', AUTH_SECRET: 'test-only-not-production-secret-32-characters', NODE_ENV: 'test' },
} });
