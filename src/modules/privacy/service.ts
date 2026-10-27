import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { db } from '../../lib/db';
import { assertRequestOwner, consentAllows } from './policy';
import {releasePendingPhysicalOrders} from '../commerce/infrastructure/checkout';
import {closePendingPhotoOrders,photoOrderInclude,photoOrderView} from '../commerce/infrastructure/photo-checkout';
import {redactRatingText,exportRatingData} from '../ratings/infrastructure/privacy';
import {redactServiceReviewText,exportServiceReviewData} from '../ratings/infrastructure/service-privacy';
import {redactPartnerData,exportPartnerData} from '../partners/infrastructure/privacy';
import {exportProtectedCommerce} from '../commerce/infrastructure/protected-privacy';
export const purposes = ['analytics', 'travel_notifications'] as const;
export const consentVersion = () => process.env.CONSENT_POLICY_VERSION ?? 'privacy-v1-dev';
async function lockUser(tx: Prisma.TransactionClient, userId: string) {
  await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR NO KEY UPDATE`;
  const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.deletedAt) throw new Error('AUTH_REQUIRED');
  return user;
}
export async function recordConsent(userId: string, purpose: string, granted: boolean) {
  z.enum(purposes).parse(purpose);
  return db.$transaction(async tx => {
    await lockUser(tx, userId);
    const record = await tx.consentRecord.create({ data: { userId, purpose, granted, version: consentVersion() } });
    await tx.auditEvent.create({ data: { actorId: userId, action: granted ? 'privacy.consent.granted' : 'privacy.consent.withdrawn', resourceId: record.id, metadata: { purpose, version: record.version } } });
    return record;
  });
}
export async function privacySummary(userId: string) {
  const records = await db.consentRecord.findMany({ where: { userId }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] });
  const requests = await db.dataRequest.findMany({ where: { userId }, select: { id: true, kind: true, status: true, createdAt: true, expiresAt: true }, orderBy: { createdAt: 'desc' } });
  return { version: consentVersion(), preferences: Object.fromEntries(purposes.map(purpose => [purpose, consentAllows(records, purpose, consentVersion(), new Date())])), records, requests };
}
export async function requestData(userId: string, kind: string) {
  z.enum(['EXPORT', 'DELETE']).parse(kind);
  return db.$transaction(async tx => {
    await lockUser(tx, userId);
    const request = await tx.dataRequest.create({ data: { userId, kind } });
    await tx.auditEvent.create({ data: { actorId: userId, action: 'privacy.request.created', resourceId: request.id, metadata: { kind } } });
    return request;
  });
}
/** Internal worker entry point. Client routes supply a server-created request ID. */
export async function processDataRequest(id: string) {
  return db.$transaction(async tx => {
    const initial = await tx.dataRequest.findUniqueOrThrow({ where: { id } });
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${initial.userId} FOR NO KEY UPDATE`;
    const request = await tx.dataRequest.findUniqueOrThrow({ where: { id } });
    if (request.status !== 'PENDING') return;
    const user = await tx.user.findUniqueOrThrow({ where: { id: request.userId } });
    const now = new Date();
    if (user.deletedAt) {
      await tx.dataRequest.update({ where: { id }, data: { status: 'EXPIRED', result: Prisma.DbNull, completedAt: now } });
      return;
    }
    if (request.kind === 'DELETE') {
      await releasePendingPhysicalOrders(tx,user.id,now,true);
      await closePendingPhotoOrders(tx,user.id,now,true);
      await tx.cart.deleteMany({where:{userId:user.id}});
      await tx.session.deleteMany({ where: { userId: user.id } });
      await tx.account.deleteMany({ where: { userId: user.id } });
      await tx.verification.deleteMany({ where: { identifier: user.email } });
      await tx.roleAssignment.deleteMany({ where: { userId: user.id } });
      await tx.subscription.updateMany({ where: { userId: user.id }, data: { status: 'CANCELED', graceUntil: null } });
      await tx.dataRequest.updateMany({ where: { userId: user.id, kind: 'EXPORT' }, data: { result: Prisma.DbNull, status: 'EXPIRED' } });
      await tx.user.update({ where: { id: user.id }, data: { name: 'Deleted account', email: `${user.id}@deleted.invalid`, image: null, emailVerified: false, deletedAt: now } });
      await redactRatingText(tx,user.id,id);
      await redactServiceReviewText(tx,user.id,id);
      await redactPartnerData(tx,user.id,id);
      await tx.auditEvent.create({ data: { actorId: user.id, action: 'privacy.account.pseudonymized', resourceId: id } });
      await tx.dataRequest.update({ where: { id }, data: { status: 'COMPLETED', completedAt: now } });
    } else if (request.kind === 'EXPORT') {
      const consents = await tx.consentRecord.findMany({ where: { userId: user.id } });
      const subscriptions = await tx.subscription.findMany({ where: { userId: user.id }, select: { id: true, planVersionId: true, status: true, expiresAt: true } });
      const orders = await tx.order.findMany({ where: { userId: user.id }, select: { id: true, amountMinor: true, currency: true, status: true, createdAt: true } });
      const cart=await tx.cart.findUnique({where:{userId:user.id},select:{version:true,items:{select:{productId:true,quantity:true},orderBy:{productId:'asc'}}}});
      const physicalOrders=await tx.physicalOrder.findMany({where:{userId:user.id},select:{id:true,number:true,snapshot:true,shipping:true,amountMinor:true,currency:true,status:true,paymentStatus:true,createdAt:true,operation:true,refund:{select:{id:true,status:true,amountMinor:true,currency:true,policyVersion:true,createdAt:true}},operationEvents:{select:{kind:true,after:true,createdAt:true}}}});
      const photoOrders=await tx.photoOrder.findMany({where:{userId:user.id},include:photoOrderInclude,orderBy:[{createdAt:'asc'},{id:'asc'}]});
      const auditEvents = await tx.auditEvent.findMany({ where: { actorId: user.id }, select: { action: true, resourceId: true, createdAt: true } });
      const productRatings=await exportRatingData(tx,user.id);
      const serviceReviews=await exportServiceReviewData(tx,user.id);
      const partners=await exportPartnerData(tx,user.id);
      const protectedCommerce=await exportProtectedCommerce(tx,user.id);
      const result = JSON.parse(JSON.stringify({ user: { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt }, consents, subscriptions, orders: orders.map(order => ({ ...order, amountMinor: order.amountMinor.toString() })), physicalOrders:physicalOrders.map(order=>({...order,amountMinor:order.amountMinor.toString(),refund:order.refund?{...order.refund,amountMinor:order.refund.amountMinor.toString()}:null})),photoOrders:photoOrders.map(photoOrderView), cart, auditEvents,productRatings,serviceReviews,partners,protectedCommerce })) as Prisma.InputJsonObject;
      const retention = await tx.retentionPolicy.findUnique({ where: { scope: 'export' } });
      const days = retention?.enabled ? retention.days : 7;
      if (days < 1 || days > 30) throw new Error('INVALID_RETENTION_POLICY');
      await tx.dataRequest.update({ where: { id }, data: { status: 'COMPLETED', result, completedAt: now, expiresAt: new Date(now.getTime() + days * 86400000) } });
      await tx.auditEvent.create({ data: { actorId: user.id, action: 'privacy.export.completed', resourceId: id } });
    } else throw new Error('INVALID_TRANSITION');
  });
}
export async function downloadExport(id: string, userId: string) {
  const request = await db.dataRequest.findUniqueOrThrow({ where: { id } });
  assertRequestOwner(request.userId, userId);
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.deletedAt || request.kind !== 'EXPORT' || request.status !== 'COMPLETED' || !request.result || !request.expiresAt || request.expiresAt <= new Date()) throw new Error('FORBIDDEN');
  return request.result;
}
export async function expireExports(now = new Date()) {
  return db.dataRequest.updateMany({ where: { kind: 'EXPORT', expiresAt: { lte: now }, status: 'COMPLETED' }, data: { result: Prisma.DbNull, status: 'EXPIRED' } });
}
