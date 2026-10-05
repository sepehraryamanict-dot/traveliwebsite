import { expect, test } from 'vitest';
import { consentAllows, assertRequestOwner } from './policy';
test('consent requires explicit current evidence and withdrawal wins', () => {
  const record = { purpose: 'analytics', version: 'v1', granted: true, createdAt: new Date(100) };
  expect(consentAllows([], 'analytics', 'v1', new Date(300))).toBe(false);
  expect(consentAllows([record], 'analytics', 'v1', new Date(300))).toBe(true);
  expect(consentAllows([record], 'analytics', 'v2', new Date(300))).toBe(false);
  expect(consentAllows([record], 'marketing', 'v1', new Date(300))).toBe(false);
  expect(consentAllows([record], 'analytics', 'v1', new Date(50))).toBe(false);
  expect(consentAllows([record, { ...record, granted: false, createdAt: new Date(200) }], 'analytics', 'v1', new Date(300))).toBe(false);
});
test('exports are restricted to their owner', () => {
  expect(() => assertRequestOwner('one', 'two')).toThrow('FORBIDDEN');
  expect(() => assertRequestOwner('one', 'one')).not.toThrow();
});
