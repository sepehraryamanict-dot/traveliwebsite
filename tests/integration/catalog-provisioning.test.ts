import { afterAll, expect, test, vi } from 'vitest';
import { db } from '../../src/lib/db';
import { provisionCatalogCategories } from '../../src/modules/products/infrastructure/categories';
afterAll(() => db.$disconnect());
test('production taxonomy provisioning is repeatable and creates no sample products', async () => {
  const id = `configured-${crypto.randomUUID()}`;
  const input = [{ id, storefront: 'JEWELI', slug: id, name: 'دسته تأییدشده' }];
  try {
    vi.stubEnv('NODE_ENV', 'production');
    await provisionCatalogCategories(db, input);
    await provisionCatalogCategories(db, input);
    expect(await db.productCategory.count({ where: { id } })).toBe(1);
    expect(await db.productCategory.findUnique({ where: { id } })).toMatchObject(input[0]);
    expect(await db.product.count({ where: { categoryId: id } })).toBe(0);
  } finally { vi.unstubAllEnvs(); }
});
test('invalid taxonomy and attempted identity changes cannot leave partial writes', async () => {
  const id = `configured-${crypto.randomUUID()}`;
  await expect(provisionCatalogCategories(db, [{ id, storefront: 'JEWELI', slug: '../invalid', name: 'نام' }])).rejects.toThrow();
  expect(await db.productCategory.findUnique({ where: { id } })).toBeNull();
  await provisionCatalogCategories(db, [{ id, storefront: 'JEWELI', slug: id, name: 'اصل' }]);
  const newId = `configured-${crypto.randomUUID()}`;
  await expect(provisionCatalogCategories(db, [{ id: newId, storefront: 'JEWELI', slug: newId, name: 'جدید' }, { id, storefront: 'TRAVEL_SHOP', slug: id, name: 'تغییر مجاز نیست' }])).rejects.toThrow('CATEGORY_IDENTITY_CONFLICT');
  expect(await db.productCategory.findUnique({ where: { id: newId } })).toBeNull();
  expect(await db.productCategory.findUnique({ where: { id } })).toMatchObject({ storefront: 'JEWELI', name: 'اصل' });
});
