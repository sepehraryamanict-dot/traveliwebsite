import { startTestDatabase } from '../tests/integration/setup';
import { execFileSync } from 'node:child_process';
const cluster = await startTestDatabase();
try {
  execFileSync(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', ...process.argv.slice(2)], {
    env: { ...process.env, DATABASE_URL: cluster.url, APP_URL: 'http://127.0.0.1:3000', AUTH_SECRET: 'test-only-not-production-secret-32-characters', PAYMENT_PROVIDER: 'local', NODE_ENV: 'development' }, stdio: 'inherit', windowsHide: true,
  });
} catch { process.exitCode = 1; } finally { await cluster.stop(); }
