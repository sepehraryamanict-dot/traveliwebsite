import type { PrismaClient } from '@prisma/client';
export async function seedMembership(database: PrismaClient) {
  const currency = process.env.SETTLEMENT_CURRENCY ?? 'IRR';
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error('Invalid ISO currency');
  const plans = [
    { id: 'public', name: 'Public', price: '0', duration: null, codes: ['gallery.public'] },
    { id: 'exclusive', name: 'Exclusive', price: process.env.SEED_EXCLUSIVE_PRICE_MINOR ?? '1000000', duration: 30, codes: ['gallery.public', 'gallery.exclusive'] },
    { id: 'vip', name: 'VIP', price: process.env.SEED_VIP_PRICE_MINOR ?? '2000000', duration: 30, codes: ['gallery.public', 'gallery.exclusive', 'gallery.vip'] },
  ];
  for (const code of ['gallery.public', 'gallery.exclusive', 'gallery.vip']) await database.entitlement.upsert({ where: { code }, create: { code }, update: {} });
  for (const plan of plans) {
    if (!/^\d+$/.test(plan.price)) throw new Error('Seed price must be integer minor units');
    await database.plan.upsert({ where: { id: plan.id }, create: { id: plan.id, name: plan.name }, update: {} });
    await database.planVersion.upsert({ where: { id: `${plan.id}-v1` }, create: { id: `${plan.id}-v1`, planId: plan.id, version: 1, currency, amountMinor: BigInt(plan.price), durationDays: plan.duration }, update: {} });
    for (const code of plan.codes) await database.planVersionEntitlement.upsert({ where: { planVersionId_entitlementCode: { planVersionId: `${plan.id}-v1`, entitlementCode: code } }, create: { planVersionId: `${plan.id}-v1`, entitlementCode: code }, update: {} });
  }
  for (const tier of ['public', 'exclusive', 'vip']) {
    const mediaId = `media-${tier}`;
    await database.mediaAsset.upsert({ where: { id: mediaId }, create: { id: mediaId, storageKey: `protected/${tier}`, mimeType: 'image/svg+xml', alt: `نمونه محلی ${tier}`, visibility: tier === 'public' ? 'public' : 'private' }, update: {} });
    await database.gallery.upsert({ where: { id: tier }, create: { id: tier, title: `گالری ${tier}`, entitlementCode: `gallery.${tier}` }, update: {} });
    await database.galleryItem.upsert({ where: { id: `${tier}-sample` }, create: { id: `${tier}-sample`, galleryId: tier, title: `روایت ${tier}`, publicPreview: 'تصویر نمونه برای محیط توسعه', protectedBody: `${tier} local narrative`, mediaId }, update: {} });
  }
}
