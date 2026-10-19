import { expect, test } from 'vitest';
import { redact, correlationId } from './logging';
test('nested credentials and personal data are redacted', () => {
  expect(redact({ password: 'secret', nested: { authorization: 'Bearer abc', email: 'person@example.test', cookie: 'session', token: 'abc', signature: 'sig' }, url: 'postgresql://user:secret@localhost/db', code: 'CONFLICT' })).toEqual({ password: '[REDACTED]', nested: { authorization: '[REDACTED]', email: '[REDACTED]', cookie: '[REDACTED]', token: '[REDACTED]', signature: '[REDACTED]' }, url: '[REDACTED]', code: 'CONFLICT' });
});
test('only bounded safe correlation IDs are reused', () => {
  expect(correlationId('request-123')).toBe('request-123');
  expect(correlationId('evil\nheader')).toMatch(/^[a-f0-9-]{36}$/);
});
