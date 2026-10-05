import { describe, expect, it } from 'vitest';
import { loadEnvironment } from './env';
const valid = { DATABASE_URL: 'postgresql://traveli:traveli@localhost:5432/traveli', AUTH_SECRET: 'a'.repeat(32), APP_URL: 'http://localhost:3000' };
describe('environment', () => {
  it('loads IRR and disabled AI defaults', () => {
    expect(loadEnvironment(valid)).toMatchObject({ currency: 'IRR', aiEnabled: false });
  });
  it('rejects missing database', () => {
    expect(() => loadEnvironment({ ...valid, DATABASE_URL: '' })).toThrow();
  });
  it('rejects weak auth secrets and invalid origins', () => {
    expect(() => loadEnvironment({ ...valid, AUTH_SECRET: 'weak' })).toThrow();
    expect(() => loadEnvironment({ ...valid, APP_URL: 'broken' })).toThrow();
  });
  it('rejects local payments in production', () => {
    expect(() => loadEnvironment({ ...valid, NODE_ENV: 'production', PAYMENT_PROVIDER: 'local' })).toThrow();
  });
});
