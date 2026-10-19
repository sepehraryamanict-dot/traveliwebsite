import { createHash } from 'node:crypto';
import { db } from '../../lib/db';
import type { PaymentProvider } from './port';
import { money, orderTransition } from './money';
export async function handleWebhook(provider: PaymentProvider, rawBody: string, signature: string) {
  const event = provider.verify(rawBody, signature);
  const payloadHash = createHash('sha256').update(rawBody).digest('hex');
  const eventKey = { provider: provider.name, eventId: event.eventId };
  const previous = await db.providerEvent.findUnique({ where: { provider_eventId: eventKey } });
  if (previous) { if (previous.payloadHash !== payloadHash) throw new Error('CONFLICT'); return { replayed: true }; }
  try {
    return await db.$transaction(async tx => {
      const identity = await tx.order.findUniqueOrThrow({ where: { id: event.orderId }, select: { userId: true } });
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${identity.userId} FOR UPDATE`;
      const order = await tx.order.findUniqueOrThrow({ where: { id: event.orderId }, include: { user: true, planVersion: { include: { benefits: true } }, attempts: true } });
      if (order.user.deletedAt) throw new Error('INVALID_TRANSITION');
      if (money(event.amountMinor, event.currency, order.currency) !== order.amountMinor || !order.attempts.some(item => item.provider === provider.name && item.providerReference === event.providerReference)) throw new Error('FORBIDDEN');
      await tx.providerEvent.create({ data: { ...eventKey, payloadHash, orderId: order.id } });
      if (order.status === 'PAID' && event.outcome === 'success') return { replayed: true };
      const next = orderTransition(order.status, event.outcome === 'success' ? 'PAID' : 'FAILED');
      const updated = await tx.order.updateMany({ where: { id: order.id, status: 'PENDING' }, data: { status: next } });
      if (!updated.count) {
        const current = await tx.order.findUniqueOrThrow({ where: { id: order.id } });
        if (current.status === 'PAID' && next === 'PAID') return { replayed: true };
        throw new Error('INVALID_TRANSITION');
      }
      await tx.paymentAttempt.update({ where: { providerReference: event.providerReference }, data: { status: next } });
      if (next === 'PAID') {
        const subscription = await tx.subscription.create({ data: { id: `subscription-${order.id}`, orderId: order.id, userId: order.userId, planVersionId: order.planVersionId, status: 'ACTIVE', expiresAt: new Date(Date.now() + order.planVersion.durationDays! * 86400000) } });
        for (const benefit of order.planVersion.benefits) {
          await tx.userEntitlement.create({ data: { userId: order.userId, subscriptionId: subscription.id, entitlementCode: benefit.entitlementCode } });
          await tx.auditEvent.create({ data: { actorId: order.userId, action: 'entitlement.granted', resourceId: subscription.id, metadata: { code: benefit.entitlementCode } } });
        }
        await tx.auditEvent.create({ data: { actorId: order.userId, action: 'subscription.activated', resourceId: subscription.id } });
      }
      await tx.auditEvent.create({ data: { actorId: order.userId, action: `payment.${next.toLowerCase()}`, resourceId: order.id } });
      return { replayed: false };
    });
  } catch (error) {
    const existing = await db.providerEvent.findUnique({ where: { provider_eventId: eventKey } });
    if (existing?.payloadHash === payloadHash) return { replayed: true };
    throw error;
  }
}
