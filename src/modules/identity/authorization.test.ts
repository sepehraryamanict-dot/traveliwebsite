import { describe, expect, it } from 'vitest';
import { authorizeSession } from './authorization';
const session = { userId: 'u1', expiresAt: new Date('2030-01-01'), roles: ['Member'] };
describe('server authorization', () => {
  it('rejects unauthenticated requests', () => {
    expect(() => authorizeSession(null, new Date('2026-10-05'))).toThrow('AUTH_REQUIRED');
  });
  it('rejects expired sessions at the exact boundary', () => {
    expect(() => authorizeSession(session, new Date('2030-01-01'))).toThrow('AUTH_REQUIRED');
  });
  it('does not treat membership or forged client claims as admin roles', () => {
    expect(() => authorizeSession({ ...session, roles: ['VIP'] }, new Date('2026-10-05'), 'Admin')).toThrow('FORBIDDEN');
  });
  it('permits a current admin role', () => {
    expect(authorizeSession({ ...session, roles: ['Admin'] }, new Date('2026-10-05'), 'Admin')).toBe('u1');
  });
});
