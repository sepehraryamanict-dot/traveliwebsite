import { describe, expect, it } from 'vitest';
import { LocalPaymentProvider } from './local';
describe('local payment signatures', () => {
  it('accepts authentic callbacks', () => {
    const provider = new LocalPaymentProvider('a'.repeat(32));
    const webhook = provider.simulate({ orderId: 'o1', amountMinor: '100', currency: 'IRR', outcome: 'success' });
    expect(provider.verify(webhook.body, webhook.signature).orderId).toBe('o1');
  });
  it('rejects altered callbacks', () => {
    const provider = new LocalPaymentProvider('a'.repeat(32));
    const webhook = provider.simulate({ orderId: 'o1', amountMinor: '100', currency: 'IRR', outcome: 'success' });
    expect(() => provider.verify(webhook.body.replace('100', '1'), webhook.signature)).toThrow('FORBIDDEN');
    expect(() => provider.verify(webhook.body, 'bad')).toThrow('FORBIDDEN');
  });
});
