import { defineConfig } from 'vitest/config';
export default defineConfig({ test: {
  include: ['tests/operations/restore.test.ts','tests/operations/destination-migration.test.ts','tests/operations/per-purchase-rating-migration.test.ts','tests/operations/service-review-migration.test.ts','tests/operations/editorial-migration.test.ts','tests/operations/partners-migration.test.ts','tests/operations/protected-commerce-migration.test.ts','tests/operations/protected-commerce-restore.test.ts','tests/operations/partner-ranking-migration.test.ts','tests/operations/partner-ranking-restore.test.ts'], environment: 'node', testTimeout: 180000,
  env: { APP_URL: 'http://localhost:3000', AUTH_SECRET: 'restore-test-only-secret-at-least-32-characters', NODE_ENV: 'test' },
} });
