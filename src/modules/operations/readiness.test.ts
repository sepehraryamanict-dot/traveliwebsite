import { expect, test } from 'vitest';
import { checkReadiness } from './readiness';
const env = { DATABASE_URL: 'postgresql://local:local@localhost/traveli', AUTH_SECRET: 'test-ready-secret-32-characters-long', APP_URL: 'http://localhost:3000' };
test('readiness requires configuration, database and release data', async () => {
  expect((await checkReadiness(env, async () => true)).ready).toBe(true);
  expect((await checkReadiness({}, async () => true)).ready).toBe(false);
  expect((await checkReadiness(env, async () => false)).ready).toBe(false);
  expect((await checkReadiness(env, async () => { throw new Error('sensitive db secret'); })).ready).toBe(false);
});
