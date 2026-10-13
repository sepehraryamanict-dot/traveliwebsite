import { afterAll, expect, test } from 'vitest';
import { db } from '../../src/lib/db';
import { LocalPublicSearchProvider } from '../../src/modules/search/local-provider';
import { ContentManagementService } from '../../src/modules/content/application/service';
import { PrismaContentRepository } from '../../src/modules/content/infrastructure/repository';
import { ProductManagementService } from '../../src/modules/products/application/service';
import { PrismaProductRepository } from '../../src/modules/products/infrastructure/repository';
const provider = new LocalPublicSearchProvider();
afterAll(() => db.$disconnect());
async function actor() { return { id: (await db.user.findUniqueOrThrow({ where: { email: 'admin@example.test' } })).id, roles: ['Admin'] }; }
test('only anonymous public Persian gallery projections enter search, without protected fields or media keys', async () => {
  const id = crypto.randomUUID();
  const privateGallery = await db.gallery.findFirstOrThrow({ where: { entitlementCode: { not: 'gallery.public' } } });
  const media = await db.mediaAsset.create({ data: { storageKey: `search-${id}`, mimeType: 'image/svg+xml', alt: 'نمونه' } });
  const gallery = await db.gallery.create({ data: { id, title: 'جست‌وجوی عمومی', locale: 'fa', entitlementCode: 'gallery.public' } });
  await db.galleryItem.createMany({ data: [
    { id: `public-${id}`, galleryId: gallery.id, title: 'تصویر عمومی', publicPreview: 'پیش‌نمایش عمومی', protectedBody: 'NEVER_PROJECT_THIS_BODY', mediaId: media.id },
    { id: `private-${id}`, galleryId: privateGallery.id, title: 'NEVER_PROJECT_PRIVATE_TITLE', publicPreview: 'NEVER_PROJECT_PRIVATE_PREVIEW', protectedBody: 'PRIVATE_BODY', mediaId: media.id },
  ] });
  const docs = await provider.documents();
  expect(docs.find(doc => doc.id === `public-${id}`)).toMatchObject({ kind: 'gallery', text: 'پیش‌نمایش عمومی', href: `/fa/gallery#gallery-public-${id}` });
  expect(docs.some(doc => doc.id === `private-${id}`)).toBe(false);
  expect(JSON.stringify(docs)).not.toMatch(/NEVER_PROJECT|PRIVATE_BODY|storageKey|protectedBody/);
  expect(docs.some(doc => doc.title === 'نمونه گردنبند پیش‌نویس')).toBe(false);
});
test('content search retains published copy while edited and drops it when archived', async () => {
  const user = await actor(); const service = new ContentManagementService(new PrismaContentRepository(db));
  let item = await service.create(user, { locale: 'fa', kind: 'news', slug: `search-${crypto.randomUUID()}`, title: 'خبر منتشرشده', body: 'متن عمومی' });
  expect((await provider.documents()).some(doc => doc.id === item.id)).toBe(false);
  for (const state of ['Internal Review', 'Approved', 'Published'] as const) item = await service.move(user, item.id, item.version, state);
  item = await service.edit(user, item.id, item.version, { title: 'UNPUBLISHED_NEWS', body: 'UNPUBLISHED_BODY' });
  expect((await provider.documents()).find(doc => doc.id === item.id)).toMatchObject({ title: 'خبر منتشرشده', text: 'متن عمومی', href: `/fa/news/${item.slug}` });
  await service.move(user, item.id, item.version, 'Archived');
  expect((await provider.documents()).some(doc => doc.id === item.id)).toBe(false);
});
test('product search uses published title slug and category rather than edited draft values', async () => {
  const user = await actor(); const service = new ProductManagementService(new PrismaProductRepository(db), 'IRR');
  const slug = `search-${crypto.randomUUID()}`;
  const values = { sku: slug, storefront: 'JEWELI' as const, categoryId: 'jeweli-rings', slug, title: 'محصول منتشرشده', body: 'متن عمومی', specifications: [], currency: 'IRR' };
  let item = await service.create(user, values);
  for (const state of ['Internal Review', 'Approved', 'Published'] as const) item = await service.move(user, item.id, item.version, state);
  const { sku, storefront, ...editable } = values; void sku; void storefront;
  item = await service.edit(user, item.id, item.version, { ...editable, title: 'UNPUBLISHED_PRODUCT', slug: `${slug}-draft` });
  expect((await provider.documents()).find(doc => doc.id === item.id)).toMatchObject({ title: 'محصول منتشرشده', href: `/fa/jeweli/${slug}` });
  expect(JSON.stringify(await provider.documents())).not.toContain('UNPUBLISHED_PRODUCT');
  await service.move(user, item.id, item.version, 'Archived');
  expect((await provider.documents()).some(doc => doc.id === item.id)).toBe(false);
});
