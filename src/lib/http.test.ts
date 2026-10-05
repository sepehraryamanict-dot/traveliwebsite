import { afterEach, describe, expect, it, vi } from 'vitest';
import { requireSameOrigin } from './http';
afterEach(() => vi.unstubAllEnvs());
describe('trusted mutation origin', () => {
  it('accepts the configured public origin behind a rewritten server hostname', () => {
    vi.stubEnv('APP_URL', 'https://traveli.test');
    expect(() => requireSameOrigin(new Request('http://localhost:3000/api/orders', { headers: { origin: 'https://traveli.test' } }))).not.toThrow();
  });
  it('rejects attacker-controlled request host and origin', () => {
    vi.stubEnv('APP_URL', 'https://traveli.test');
    expect(() => requireSameOrigin(new Request('https://attacker.test/api/orders', { headers: { origin: 'https://attacker.test' } }))).toThrow('FORBIDDEN');
  });
});
