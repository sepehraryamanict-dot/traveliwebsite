import { afterAll, describe, expect, it } from 'vitest';
import { db } from '../../src/lib/db';
import { createAuth } from '../../src/lib/auth/config';
import { createOrder } from '../../src/modules/orders/service';
import { DevelopmentFinancialPolicy } from '../../src/modules/orders/policy';
import { LocalPaymentProvider } from '../../src/modules/payments/local';
import { handleWebhook } from '../../src/modules/payments/service';
import { hasEntitlement } from '../../src/modules/membership/infrastructure';
afterAll(() => db.$disconnect());
const provider = new LocalPaymentProvider('payments-integration-test-secret-32-characters');
const policy = new DevelopmentFinancialPolicy();
async function member() { return (await createAuth(db).api.signUpEmail({ body: { name: 'مسافر', email: `pay-${crypto.randomUUID()}@example.test`, password: 'Local-user-password-123' } })).user.id; }
describe('atomic upgrade persistence', () => {
  it('returns one order under concurrent retries and grants once under concurrent callbacks', async () => {
    const userId = await member();
    const orders = await Promise.all([createOrder(userId, 'vip-v1', 'same-request', provider, policy), createOrder(userId, 'vip-v1', 'same-request', provider, policy)]);
    expect(orders[0].id).toBe(orders[1].id);
    const order = orders[0];
    const webhook = provider.simulate({ orderId: order.id, amountMinor: order.amountMinor.toString(), currency: order.currency, outcome: 'success' });
    await Promise.all([handleWebhook(provider, webhook.body, webhook.signature), handleWebhook(provider, webhook.body, webhook.signature)]);
    expect(await db.subscription.count({ where: { orderId: order.id } })).toBe(1);
    expect(await db.userEntitlement.count({ where: { subscription: { orderId: order.id } } })).toBe(3);
    expect(await db.providerEvent.count({ where: { orderId: order.id } })).toBe(1);
    expect(await db.auditEvent.count({ where: { action: 'subscription.activated', actorId: userId } })).toBe(1);
    const failure = provider.simulate({ orderId: order.id, amountMinor: order.amountMinor.toString(), currency: order.currency, outcome: 'failed' });
    await expect(handleWebhook(provider, failure.body, failure.signature)).rejects.toThrow('INVALID_TRANSITION');
    expect(await hasEntitlement(userId, 'gallery.vip')).toBe(true);
  });
  it('does not activate a failed payment and rejects a signed but incorrect amount', async () => {
    const userId = await member();
    const order = await createOrder(userId, 'vip-v1', 'failed-request', provider, policy);
    const tampered = provider.simulate({ orderId: order.id, amountMinor: '1', currency: 'IRR', outcome: 'success' });
    await expect(handleWebhook(provider, tampered.body, tampered.signature)).rejects.toThrow('FORBIDDEN');
    const failure = provider.simulate({ orderId: order.id, amountMinor: order.amountMinor.toString(), currency: order.currency, outcome: 'failed' });
    await handleWebhook(provider, failure.body, failure.signature);
    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe('FAILED');
    expect(await hasEntitlement(userId, 'gallery.vip')).toBe(false);
    expect(await db.subscription.count({ where: { orderId: order.id } })).toBe(0);
  });
});
