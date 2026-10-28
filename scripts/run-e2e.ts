import { startTestDatabase } from '../tests/integration/setup';
import { execFileSync } from 'node:child_process';
import { appOrigin } from '../tests/e2e/origin';
import {randomUUID} from 'node:crypto';
const cluster = await startTestDatabase();
try {
  execFileSync(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', ...process.argv.slice(2)], {
    env: { ...process.env, TRAVELI_BUILD_TARGET: 'e2e', TRAVELI_E2E_RUN_ID:'browser-'+randomUUID(), DATABASE_URL: cluster.url, APP_URL: appOrigin, AUTH_SECRET: 'test-only-not-production-secret-32-characters', PAYMENT_PROVIDER: 'local', NODE_ENV: 'development' }, stdio: 'inherit', windowsHide: true,
  });
} catch { process.exitCode = 1; } finally { await cluster.stop(); }
