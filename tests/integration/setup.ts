import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, unlinkSync, existsSync, readFileSync,cpSync,readdirSync,copyFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { arch, platform, tmpdir } from 'node:os';
import { createServer } from 'node:net';
import type { TestProject } from 'vitest/node';
export async function startTestDatabase(options:{beforeMigration?:string;skipSeed?:boolean}={}) {
  const databaseRoot = process.env.TRAVELI_TEST_POSTGRES_BIN ? resolve(tmpdir(), 'traveli-test-db') : resolve('.local/test-db');
  mkdirSync(databaseRoot, { recursive: true });
  const databaseDir = mkdtempSync(resolve(databaseRoot, 'run-'));
  const bundled = await import(`@embedded-postgres/${platform() === 'win32' ? 'windows' : platform()}-${arch()}`);
  const binDir = process.env.TRAVELI_TEST_POSTGRES_BIN;
  const { pg_ctl, initdb } = binDir
    ? { pg_ctl: resolve(binDir, platform() === 'win32' ? 'pg_ctl.exe' : 'pg_ctl'), initdb: resolve(binDir, platform() === 'win32' ? 'initdb.exe' : 'initdb') }
    : bundled;
  const port = await new Promise<number>((accept, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') return reject(new Error('No available test port'));
      server.close(() => accept(address.port));
    });
  });
  const databaseUrl = `postgresql://traveli:traveli-test-only@127.0.0.1:${port}/traveli_test`;
  const passwordFile = resolve(databaseDir, '..', `password-${port}`);
  writeFileSync(passwordFile, 'traveli-test-only\n', { mode: 0o600 });
  try {
    execFileSync(initdb, ['-D', databaseDir, '--username=traveli', `--pwfile=${passwordFile}`, '--auth=scram-sha-256', '--encoding=UTF8', '--locale=C'], { windowsHide: true, stdio: 'ignore', timeout: 60000 });
    execFileSync(pg_ctl, ['-D', databaseDir, '-l', resolve(databaseDir, 'server.log'), '-o', `-p ${port} -h 127.0.0.1`, '-w', 'start'], { windowsHide: true, stdio: 'ignore', timeout: 30000 });
  } catch (error) {
    const log = resolve(databaseDir, 'server.log');
    throw new Error(`PostgreSQL test startup failed: ${String(error)}\n${existsSync(log) ? readFileSync(log, 'utf8') : ''}`);
  } finally { unlinkSync(passwordFile); }
  try {
    const admin = new PrismaClient({ datasources: { db: { url: databaseUrl.replace('/traveli_test', '/postgres') } } });
    try { await admin.$executeRawUnsafe('CREATE DATABASE traveli_test'); } finally { await admin.$disconnect(); }
    let schemaArgs:string[]=[];
    if(options.beforeMigration){
      if(!/^\d{12}_[a-z0-9_]+$/.test(options.beforeMigration))throw new Error('INVALID_MIGRATION_BOUNDARY');
      const schemaFolder=resolve(databaseDir,'..','migration-input-'+port);mkdirSync(resolve(schemaFolder,'migrations'),{recursive:true});copyFileSync(resolve('prisma/schema.prisma'),resolve(schemaFolder,'schema.prisma'));
      for(const entry of readdirSync(resolve('prisma/migrations'),{withFileTypes:true})){if(entry.isDirectory()&&entry.name<options.beforeMigration)cpSync(resolve('prisma/migrations',entry.name),resolve(schemaFolder,'migrations',entry.name),{recursive:true});else if(entry.isFile()&&entry.name==='migration_lock.toml')copyFileSync(resolve('prisma/migrations',entry.name),resolve(schemaFolder,'migrations',entry.name));}
      schemaArgs=['--schema',resolve(schemaFolder,'schema.prisma')];
    }
    execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy',...schemaArgs], { env: { ...process.env, DATABASE_URL: databaseUrl }, stdio: 'inherit', timeout: 60000 });
    if(!options.skipSeed)execFileSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'prisma/seed.ts'], { env: { ...process.env, DATABASE_URL: databaseUrl, NODE_ENV: 'test', APP_URL: 'http://localhost:3000', AUTH_SECRET: 'test-only-not-production-secret-32-characters', SEED_ADMIN_EMAIL: 'admin@example.test', SEED_ADMIN_PASSWORD: 'Local-test-admin-password-123' }, stdio: 'inherit', timeout: 120000 });
  } catch (error) {
    execFileSync(pg_ctl, ['-D', databaseDir, '-m', 'fast', '-w', 'stop'], { windowsHide: true, stdio: 'ignore', timeout: 30000 });
    throw error;
  }
  return { url: databaseUrl, directory: databaseDir, stop: async () => { execFileSync(pg_ctl, ['-D', databaseDir, '-m', 'fast', '-w', 'stop'], { windowsHide: true, stdio: 'ignore', timeout: 30000 }); } };
}
export default async function setup(project: TestProject) {
  const cluster = await startTestDatabase();
  project.provide('databaseUrl', cluster.url);
  return cluster.stop;
}
