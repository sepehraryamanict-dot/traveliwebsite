import { describe, expect, it } from 'vitest';
import { previewAuthorized } from './preview';
const record = { contentId: 'c1', expiresAt: new Date('2026-10-05T10:15:00Z'), revokedAt: null };
describe('content preview capability', () => {
  it('accepts a current token only for its content', () => {
    expect(previewAuthorized(record, 'c1', new Date('2026-10-05T10:00:00Z'))).toBe(true);
    expect(previewAuthorized(record, 'c2', new Date('2026-10-05T10:00:00Z'))).toBe(false);
  });
  it('rejects expired, revoked and unknown tokens', () => {
    expect(previewAuthorized(record, 'c1', record.expiresAt)).toBe(false);
    expect(previewAuthorized({ ...record, revokedAt: new Date() }, 'c1', new Date('2026-10-05T10:00:00Z'))).toBe(false);
    expect(previewAuthorized(null, 'c1', new Date())).toBe(false);
  });
});
