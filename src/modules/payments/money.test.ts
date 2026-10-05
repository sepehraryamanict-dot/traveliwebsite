import { describe, expect, it } from 'vitest';
import { money, orderTransition } from './money';
describe('financial invariants', () => {
  it('preserves large integer IRR amounts exactly', () => { expect(money('9007199254740993', 'IRR', 'IRR')).toBe(9007199254740993n); });
  it.each([1.5, '1.5', '-1', '9223372036854775808'])('rejects invalid minor units %s', value => { expect(() => money(value, 'IRR', 'IRR')).toThrow('INVALID_MONEY'); });
  it('rejects a second settlement currency', () => { expect(() => money('100', 'USD', 'IRR')).toThrow('CURRENCY_MISMATCH'); });
  it('prevents payment state downgrade after success', () => {
    expect(orderTransition('PENDING', 'PAID')).toBe('PAID');
    expect(() => orderTransition('PAID', 'FAILED')).toThrow('INVALID_TRANSITION');
  });
});
