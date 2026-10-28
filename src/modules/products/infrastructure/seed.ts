import type { PrismaClient } from '@prisma/client';
import { ProductManagementService } from '../application/service';
import { PrismaProductRepository } from './repository';
import {catalogTaxonomy} from '../domain/taxonomy';
import {provisionCatalogCategories} from './categories';
export async function seedProducts(database: PrismaClient, actorId: string) {
  if (process.env.NODE_ENV === 'production') throw new Error('Product seed is disabled in production');
  const currency = process.env.SETTLEMENT_CURRENCY ?? 'IRR';
  const roles = await database.roleAssignment.findMany({ where: { userId: actorId } });
  const actor = { id: actorId, roles: roles.map(row => row.role) };
  const service = new ProductManagementService(new PrismaProductRepository(database), currency);
  for (const category of [
    { id: 'souvenir-handcraft', storefront: 'SOUVENIR_SHOP' as const, slug: 'handcraft', name: 'صنایع دستی و هنر محلی' },
    { id: 'souvenir-food', storefront: 'SOUVENIR_SHOP' as const, slug: 'food', name: 'خوراکی‌های محلی' },
    { id: 'souvenir-gifts', storefront: 'SOUVENIR_SHOP' as const, slug: 'gifts', name: 'هدیه و یادگاری' },
    { id: 'jeweli-rings', storefront: 'JEWELI' as const, slug: 'rings', name: 'حلقه‌ها' },
    { id: 'jeweli-necklaces', storefront: 'JEWELI' as const, slug: 'necklaces', name: 'گردنبندها' },
    { id: 'travel-camping', storefront: 'TRAVEL_SHOP' as const, slug: 'camping', name: 'کمپینگ' },
    { id: 'travel-backpacking', storefront: 'TRAVEL_SHOP' as const, slug: 'backpacking', name: 'کوله‌گردی' },
  ]) await database.productCategory.upsert({ where: { id: category.id }, create: category, update: {} });
  await provisionCatalogCategories(database,catalogTaxonomy);
  for (const kind of ['jeweli', 'travel']) await database.mediaAsset.upsert({ where: { storageKey: `catalog/${kind}-sample` }, create: { id: `catalog-${kind}-sample`, storageKey: `catalog/${kind}-sample`, mimeType: 'image/svg+xml', alt: 'طرح نمونه آزمایشی؛ تصویر محصول واقعی نیست', visibility: 'public' }, update: {} });
  await database.mediaAsset.upsert({ where: { storageKey: 'catalog/jeweli-alt-sample' }, create: { id: 'catalog-jeweli-alt-sample', storageKey: 'catalog/jeweli-alt-sample', mimeType: 'image/svg+xml', alt: 'طرح آزمایشی جایگزین جوولی', visibility: 'public' }, update: {} });
  for (const input of [
    { storefront: 'JEWELI', categoryId: 'jeweli-rings', slug: 'sample-ring', sku: 'JEWELI-SAMPLE-RING', title: 'نمونه حلقه سفر', priceMinor: '2000000', mediaId: 'catalog-jeweli-sample' },
    { storefront: 'TRAVEL_SHOP', categoryId: 'travel-camping', slug: 'sample-tent', sku: 'TRAVEL-SAMPLE-TENT', title: 'نمونه چادر سفر', priceMinor: '3000000', mediaId: 'catalog-travel-sample' },
    { storefront: 'JEWELI', categoryId: 'jeweli-necklaces', slug: 'draft-pendant', sku: 'JEWELI-DRAFT-PENDANT', title: 'نمونه گردنبند پیش‌نویس' },
  ]) {
    if (await database.product.findUnique({ where: { sku: input.sku } })) continue;
    let product = await service.create(actor, { ...input, currency, body: 'این محصول نمونه برای نمایش کاتالوگ در محیط توسعه است. خرید آنلاین در این مرحله فعال نیست.', specifications: [] });
    await database.$transaction(async tx => {
      await tx.product.update({ where: { id: product.id }, data: { seedOnly: true } });
      await tx.auditEvent.create({ data: { actorId, action: 'product.sample.classified', resourceId: product.id } });
    });
    if (input.sku !== 'JEWELI-DRAFT-PENDANT') for (const next of ['Internal Review', 'Approved', 'Published'] as const) product = await service.move(actor, product.id, product.version, next);
  }
}
