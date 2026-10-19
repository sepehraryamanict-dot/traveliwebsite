import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, openSync, closeSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { discoverBrowserSpecs, partitionBrowserSpecs } from './browser-batches.mjs';
const root = process.cwd();
mkdirSync(resolve(root, '.local'), { recursive: true });
const snapshot = mkdtempSync(resolve(tmpdir(), 'traveli-web-clean-'));
const paths = execFileSync('git', ['-c', `safe.directory=${root.replaceAll('\\', '/')}`, 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' }).split('\0').filter(path => path && path !== 'next-env.d.ts').sort();
const hash = createHash('sha256');
for (const path of paths) {
  const target = resolve(snapshot, path);
  if (relative(snapshot, target).startsWith(`..${sep}`) || !target.startsWith(snapshot + sep)) throw new Error('Invalid snapshot path');
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(resolve(root, path), target);
  hash.update(path).update(readFileSync(target));
}
const npmCli = process.env.npm_execpath;
if (!npmCli) throw new Error('Run with npm run verify:clean');
const env = { ...process.env, TRAVELI_E2E_PORT: process.env.TRAVELI_E2E_PORT ?? '3001', AUTH_SECRET: 'clean-build-only-secret-at-least-32-characters', DATABASE_URL: 'postgresql://build:build@127.0.0.1:5432/build', APP_URL: 'https://build.example.invalid', PAYMENT_PROVIDER: 'external' };
delete env.NODE_ENV;
const result = { snapshot, sourceHash: hash.digest('hex'), node: process.version, startedAt: new Date().toISOString(), steps: [] };
let failed = false;
const checks = [['ci'], ['run', 'db:generate'], ['run', 'lint'], ['run', 'typecheck'], ['test'], ['run', 'test:integration'], ['run', 'test:restore']].map(args=>({args,name:args.join(' ')}));
const browserGroups=partitionBrowserSpecs(discoverBrowserSpecs(resolve(snapshot,'tests/e2e')));
checks.push(...browserGroups.map((files,index)=>({args:['run','test:e2e','--',...files.map(file=>`tests/e2e/${file}`)],name:`run test:e2e batch${index+1}`})));
checks.push({args:['run','build'],name:'run build'});
for (const {args,name} of checks) {
  console.info(`Clean verification: ${name}`);
  const log = resolve(snapshot, `evidence-${name.replaceAll(' ', '-').replaceAll(':', '-')}.log`);
  const fd = openSync(log, 'w');
  const started = Date.now();
  const run = spawnSync(process.execPath, [npmCli, ...args], { cwd: snapshot, env, stdio: ['ignore', fd, fd], windowsHide: true, timeout: 600000 });
  closeSync(fd);
  result.steps.push({ name, args, exitCode: run.status, seconds: Math.round((Date.now() - started) / 1000), log });
  console.info(`${name}: exit ${run.status}`);
  if (run.status !== 0) { console.error(readFileSync(log, 'utf8').slice(-12000)); failed = true; break; }
}
result.completedAt = new Date().toISOString();
result.passed = !failed;
writeFileSync(resolve(root, '.local/verification-result.json'), JSON.stringify(result, null, 2));
process.exitCode = failed ? 1 : 0;
