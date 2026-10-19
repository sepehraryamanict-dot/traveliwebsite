import { describe, expect, it } from 'vitest';
import { subscriptionGrantsAccess } from './access';
const now = new Date('2026-10-05T10:00:00Z');
describe('subscription access policy', () => {
  it('grants active access only until expiry', () => {
    expect(subscriptionGrantsAccess({ status: 'ACTIVE', expiresAt: null, graceUntil: null }, now)).toBe(true);
    expect(subscriptionGrantsAccess({ status: 'ACTIVE', expiresAt: now, graceUntil: null }, now)).toBe(false);
  });
  it('requires an explicit grace period for past due access', () => {
    expect(subscriptionGrantsAccess({ status: 'PAST_DUE', expiresAt: null, graceUntil: null }, now)).toBe(false);
    expect(subscriptionGrantsAccess({ status: 'PAST_DUE', expiresAt: now, graceUntil: new Date('2026-10-06') }, now)).toBe(true);
  });
  it.each(['PENDING', 'CANCELED', 'EXPIRED'])('does not grant access for %s', status => {
    expect(subscriptionGrantsAccess({ status, expiresAt: null, graceUntil: null }, now)).toBe(false);
  });
});
