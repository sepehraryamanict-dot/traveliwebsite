import type { PrismaClient } from '@prisma/client';
import { db } from '../../lib/db';
import { subscriptionGrantsAccess } from './access';
export async function assignPublic(database: PrismaClient, userId: string) {
  const plan = await database.planVersion.findUniqueOrThrow({ where: { id: 'public-v1' }, include: { benefits: true } });
  await database.$transaction(async tx => {
    const subscription = await tx.subscription.upsert({ where: { id: `public-${userId}` }, create: { id: `public-${userId}`, userId, planVersionId: plan.id, status: 'ACTIVE' }, update: {} });
    for (const benefit of plan.benefits) {
      await tx.userEntitlement.upsert({ where: { subscriptionId_entitlementCode: { subscriptionId: subscription.id, entitlementCode: benefit.entitlementCode } }, create: { userId, subscriptionId: subscription.id, entitlementCode: benefit.entitlementCode }, update: {} });
    }
    await tx.auditEvent.create({ data: { actorId: userId, action: 'membership.public.assigned', resourceId: subscription.id } });
  });
}
export async function hasEntitlement(userId: string | null, code: string) {
  if (code === 'gallery.public') return true;
  if (!userId) return false;
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || user.deletedAt) return false;
  const grants = await db.userEntitlement.findMany({ where: { userId, entitlementCode: code }, include: { subscription: true } });
  return grants.some(grant => subscriptionGrantsAccess(grant.subscription, new Date()));
}
