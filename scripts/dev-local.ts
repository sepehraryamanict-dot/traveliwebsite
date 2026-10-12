import { startTestDatabase } from '../tests/integration/setup';
import { spawn } from 'node:child_process';
const cluster = await startTestDatabase();
const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '--hostname', '127.0.0.1'], { stdio: 'inherit', windowsHide: true, env: { ...process.env, DATABASE_URL: cluster.url, AUTH_SECRET: 'local-demo-only-secret-at-least-32-characters', APP_URL: 'http://127.0.0.1:3000', PAYMENT_PROVIDER: 'local', NODE_ENV: 'development' } });
const stop = () => child.kill();
process.on('SIGINT', stop); process.on('SIGTERM', stop);
try { await new Promise<void>((accept, reject) => { child.once('exit', code => { process.exitCode = code ?? 0; accept(); }); child.once('error', reject); }); }
finally { await cluster.stop(); }
