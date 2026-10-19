import { db } from '../../lib/db';
import type { FinancialPolicy } from './policy';
import type { PaymentProvider } from '../payments/port';
import { money } from '../payments/money';
import { Prisma } from '@prisma/client';
export async function createOrder(userId: string, planVersionId: string, idempotencyKey: string, provider: PaymentProvider, policy: FinancialPolicy) {
  const previous = await db.order.findUnique({ where: { userId_idempotencyKey: { userId, idempotencyKey } } });
  if (previous) {
    if (previous.planVersionId !== planVersionId) throw new Error('CONFLICT');
    return previous;
  }
  const plan = await db.planVersion.findUniqueOrThrow({ where: { id: planVersionId } });
  if (plan.amountMinor <= 0n || !plan.durationDays) throw new Error('INVALID_TRANSITION');
  const quote = policy.quote(money(plan.amountMinor, plan.currency, process.env.SETTLEMENT_CURRENCY ?? 'IRR'));
  money(quote.amountMinor, plan.currency, process.env.SETTLEMENT_CURRENCY ?? 'IRR');
  try { return await db.$transaction(async tx => {
    const order = await tx.order.create({ data: { userId, planVersionId, idempotencyKey, ...quote, currency: plan.currency, policyVersion: policy.version } });
    const checkout = await provider.createCheckout(order);
    await tx.paymentAttempt.create({ data: { orderId: order.id, provider: provider.name, providerReference: checkout.reference } });
    await tx.auditEvent.create({ data: { actorId: userId, action: 'order.created', resourceId: order.id } });
    return order;
  }); } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const existing = await db.order.findUnique({ where: { userId_idempotencyKey: { userId, idempotencyKey } } });
      if (existing?.planVersionId === planVersionId) return existing;
      if (existing) throw new Error('CONFLICT');
    }
    throw error;
  }
}
