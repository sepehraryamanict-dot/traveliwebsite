import { afterAll, expect, test } from 'vitest';
import { setTimeout as delay } from 'node:timers/promises';
import { db } from '../../src/lib/db';
import { createAuth } from '../../src/lib/auth/config';
import { createOrder } from '../../src/modules/orders/service';
import { DevelopmentFinancialPolicy } from '../../src/modules/orders/policy';
import { LocalPaymentProvider } from '../../src/modules/payments/local';
import { handleWebhook } from '../../src/modules/payments/service';
afterAll(() => db.$disconnect());
test('a callback waiting on account deletion cannot commit a new active subscription', async () => {
  const user = (await createAuth(db).api.signUpEmail({ body: { name: 'Race fixture', email: `race-${crypto.randomUUID()}@example.test`, password: 'Local-user-password-123' } })).user;
  const provider = new LocalPaymentProvider('race-provider-test-secret-at-least-32-characters');
  const order = await createOrder(user.id, 'vip-v1', 'race-order', provider, new DevelopmentFinancialPolicy());
  const signed = provider.simulate({ orderId: order.id, amountMinor: order.amountMinor.toString(), currency: order.currency, outcome: 'success' });
  let callback!: Promise<{ error?: string }>;
  await db.$transaction(async tx => {
    // Hold the exact user-row lock used by the privacy worker. Callback must re-read after it.
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`;
    callback = handleWebhook(provider, signed.body, signed.signature).then(() => ({}), error => ({ error: error.message }));
    const deadline = Date.now() + 4000;
    let waiting = false;
    while (Date.now() < deadline) {
      const rows = await db.$queryRaw<{ count: bigint }[]>`SELECT count(*) FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'`;
      if (rows[0].count > 0n) { waiting = true; break; }
      await delay(10);
    }
    expect(waiting).toBe(true);
    await tx.subscription.updateMany({ where: { userId: user.id }, data: { status: 'CANCELED' } });
    await tx.user.update({ where: { id: user.id }, data: { deletedAt: new Date(), name: 'Deleted account', email: `${user.id}@deleted.invalid` } });
  }, { timeout: 10000 });
  expect((await callback).error).toBe('INVALID_TRANSITION');
  expect(await db.subscription.count({ where: { userId: user.id, status: 'ACTIVE' } })).toBe(0);
  expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe('PENDING');
});
