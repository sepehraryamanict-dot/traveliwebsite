import { afterAll, beforeAll, expect, test } from 'vitest';
import { db } from '../../src/lib/db';
import { ProductManagementService } from '../../src/modules/products/application/service';
import { PrismaProductRepository } from '../../src/modules/products/infrastructure/repository';
import { publishedProduct, publishedProducts, publishedProductMediaKey } from '../../src/modules/products/infrastructure/published';
import type { ProductInput, ProductEditInput } from '../../src/modules/products/domain/types';
const service = new ProductManagementService(new PrismaProductRepository(db), 'IRR');
let actor: { id: string; roles: string[] };
const categoryId = `publication-rings-${crypto.randomUUID()}`;
const otherCategoryId = `publication-necklaces-${crypto.randomUUID()}`;
const travelCategoryId = `publication-camping-${crypto.randomUUID()}`;
const souvenirCategoryId = `publication-souvenirs-${crypto.randomUUID()}`;
const firstMediaId = 'catalog-jeweli-sample';
const secondMediaId = 'catalog-jeweli-alt-sample';
beforeAll(async () => {
  actor = { id: (await db.user.findUniqueOrThrow({ where: { email: 'admin@example.test' } })).id, roles: ['Admin'] };
  await db.productCategory.createMany({ data: [
    { id: categoryId, storefront: 'JEWELI', slug: categoryId, name: 'حلقه' },
    { id: otherCategoryId, storefront: 'JEWELI', slug: otherCategoryId, name: 'گردنبند' },
    { id: travelCategoryId, storefront: 'TRAVEL_SHOP', slug: travelCategoryId, name: 'کمپینگ' },
    { id: souvenirCategoryId, storefront: 'SOUVENIR_SHOP', slug: souvenirCategoryId, name: 'سوغات' },
  ] });
});
afterAll(() => db.$disconnect());
function input(): ProductInput { const id = crypto.randomUUID(); return { sku: id, storefront: 'JEWELI', categoryId, slug: id, title: 'عنوان منتشرشده', body: 'متن', specifications: [{ key: 'جنس', value: 'نمونه' }], priceMinor: '2000000', currency: 'IRR', mediaId: firstMediaId }; }
async function publish(values = input()) {
  let item = await service.create(actor, values);
  for (const state of ['Internal Review', 'Approved', 'Published'] as const) item = await service.move(actor, item.id, item.version, state);
  return item;
}
function editable(values: ProductInput): ProductEditInput { const { sku, storefront, ...edit } = values; void sku; void storefront; return edit; }
test('draft title, slug, category, price and media edits cannot change the approved public snapshot', async () => {
  const values = input(); const item = await publish(values);
  const draftSlug = crypto.randomUUID();
  await service.edit(actor, item.id, item.version, { ...editable(values), title: 'پیش‌نویس', slug: draftSlug, categoryId: otherCategoryId, priceMinor: '3000000', mediaId: secondMediaId });
  expect(await publishedProduct('JEWELI', values.slug)).toMatchObject({ title: 'عنوان منتشرشده', categoryId, priceMinor: '2000000', mediaId: firstMediaId });
  expect(await publishedProduct('JEWELI', draftSlug)).toBeNull();
  expect(await publishedProduct('TRAVEL_SHOP', values.slug)).toBeNull();
  expect(await publishedProductMediaKey(item.id)).toBe('catalog/jeweli-sample');
  expect((await publishedProducts('JEWELI', { category: categoryId, invalid: false })).some(product => product.id === item.id)).toBe(true);
  expect((await publishedProducts('JEWELI', { category: otherCategoryId, invalid: false })).some(product => product.id === item.id)).toBe(false);
  expect(await publishedProducts('JEWELI', { invalid: true })).toEqual([]);
});
test('one concurrent edit wins and a stale write leaves no revision or audit behind', async () => {
  const values = input(); const item = await service.create(actor, values);
  const results = await Promise.allSettled(['اول', 'دوم'].map(title => service.edit(actor, item.id, item.version, { ...editable(values), title })));
  expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
  expect(results.find(result => result.status === 'rejected')).toMatchObject({ reason: { message: 'CONFLICT' } });
  expect(await db.productRevision.count({ where: { productId: item.id } })).toBe(2);
  expect(await db.auditEvent.count({ where: { resourceId: item.id } })).toBe(2);
});
test('a member cannot read or mutate drafts and invalid state transitions are rejected', async () => {
  const values = input(); const item = await service.create(actor, values); const member = { ...actor, roles: ['Member'] };
  await expect(service.get(member, item.id)).rejects.toThrow('FORBIDDEN');
  await expect(service.list(member)).rejects.toThrow('FORBIDDEN');
  await expect(service.edit(member, item.id, item.version, editable(values))).rejects.toThrow('FORBIDDEN');
  await expect(service.move(actor, item.id, item.version, 'Published')).rejects.toThrow('INVALID_TRANSITION');
  expect(await db.productRevision.count({ where: { productId: item.id } })).toBe(1);
});
test('cross-store categories and private gallery media fail without creating records', async () => {
  const privateMedia = await db.mediaAsset.findFirstOrThrow({ where: { visibility: 'private' } });
  const values = input();
  await expect(service.create(actor, { ...values, categoryId: travelCategoryId })).rejects.toThrow('INVALID_CATEGORY');
  await expect(service.create(actor, { ...values, mediaId: privateMedia.id })).rejects.toThrow('INVALID_MEDIA');
  expect(await db.product.count({ where: { sku: values.sku } })).toBe(0);
});
test('unsupported public gallery, unknown catalog media and other-store media reject atomically', async () => {
  const gallery = await db.mediaAsset.findUniqueOrThrow({ where: { storageKey: 'protected/public' } });
  const unknown = await db.mediaAsset.create({ data: { storageKey: `catalog/unsupported-${crypto.randomUUID()}`, visibility: 'public', mimeType: 'image/svg+xml', alt: 'ناشناخته' } });
  for (const mediaId of [gallery.id, unknown.id, 'catalog-travel-sample']) {
    const values = { ...input(), mediaId };
    await expect(service.create(actor, values)).rejects.toThrow('INVALID_MEDIA');
    expect(await db.product.count({ where: { sku: values.sku } })).toBe(0);
  }
  const values = input(); const item = await service.create(actor, values);
  await expect(service.edit(actor, item.id, item.version, { ...editable(values), mediaId: 'catalog-travel-sample' })).rejects.toThrow('INVALID_MEDIA');
  expect(await db.productRevision.count({ where: { productId: item.id } })).toBe(1);
  expect(await db.auditEvent.count({ where: { resourceId: item.id } })).toBe(1);
});
test('archive from an edited draft withdraws the live snapshot and media immediately', async () => {
  const values = input(); const item = await publish(values);
  const draft = await service.edit(actor, item.id, item.version, { ...editable(values), title: 'منتشر نشود' });
  await service.move(actor, item.id, draft.version, 'Archived');
  expect(await publishedProduct('JEWELI', values.slug)).toBeNull();
  expect(await publishedProductMediaKey(item.id)).toBeNull();
  expect(await db.productRevision.count({ where: { productId: item.id } })).toBe(6);
});
test('published slug collisions roll back the losing revision, state and audit', async () => {
  const original = input(); const live = await publish(original);
  await service.edit(actor, live.id, live.version, { ...editable(original), slug: crypto.randomUUID() });
  const replacement = { ...input(), slug: original.slug };
  let candidate = await service.create(actor, replacement);
  candidate = await service.move(actor, candidate.id, candidate.version, 'Internal Review');
  candidate = await service.move(actor, candidate.id, candidate.version, 'Approved');
  await expect(service.move(actor, candidate.id, candidate.version, 'Published')).rejects.toThrow('DUPLICATE_PRODUCT');
  expect(await service.get(actor, candidate.id)).toMatchObject({ version: 3, state: 'Approved', publishedAt: null });
  expect(await db.productRevision.count({ where: { productId: candidate.id } })).toBe(3);
  expect(await db.auditEvent.count({ where: { resourceId: candidate.id } })).toBe(3);
  expect(await publishedProduct('JEWELI', original.slug)).toMatchObject({ id: live.id });
});

function souvenirInput() {
  const id = crypto.randomUUID();
  return { sku: id, storefront: 'SOUVENIR_SHOP', categoryId: souvenirCategoryId, slug: id, title: 'سوغات آزمایشی', body: 'روایت مبدأ', specifications: [], currency: 'IRR',
    souvenir: { destinationSlug: 'kerman', destinationName: 'کرمان', maker: 'کارگاه محلی', originStory: 'روایت ساخت', productionMethod: 'ساخت دستی', kind: 'HANDCRAFT', authenticityStatus: 'UNVERIFIED' } };
}
test('a draft provenance edit cannot change the published souvenir snapshot', async () => {
  const values = souvenirInput();
  let item = await service.create(actor, values);
  for (const state of ['Internal Review', 'Approved', 'Published'] as const) item = await service.move(actor, item.id, item.version, state);
  const { sku, storefront, ...editableSouvenir } = values; void sku; void storefront;
  await service.edit(actor, item.id, item.version, { ...editableSouvenir, souvenir: { ...values.souvenir, maker: 'سازندهٔ تازه' } });
  expect((await publishedProduct('SOUVENIR_SHOP', values.slug))?.souvenir).toMatchObject({ maker: 'کارگاه محلی' });
  expect((await service.get(actor, item.id)).souvenir).toMatchObject({ maker: 'سازندهٔ تازه' });
});
test('food souvenir with incomplete labeling cannot be published', async () => {
  const values = souvenirInput();
  let item = await service.create(actor, { ...values, souvenir: { ...values.souvenir, kind: 'FOOD', food: { ingredients: 'خرما' } } });
  for (const state of ['Internal Review', 'Approved'] as const) item = await service.move(actor, item.id, item.version, state);
  await expect(service.move(actor, item.id, item.version, 'Published')).rejects.toThrow('INCOMPLETE_FOOD_INFORMATION');
  expect(await publishedProduct('SOUVENIR_SHOP', values.slug)).toBeNull();
});
test('a Souvenir product cannot use a Travel Shop category', async () => {
  const values = souvenirInput();
  await expect(service.create(actor, { ...values, categoryId: travelCategoryId })).rejects.toThrow('INVALID_CATEGORY');
});
