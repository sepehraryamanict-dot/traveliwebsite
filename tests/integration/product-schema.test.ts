import { beforeAll, afterAll, expect, test } from 'vitest';
import { db } from '../../src/lib/db';
let adminId: string;
const categoryId = `schema-category-${crypto.randomUUID()}`;
beforeAll(async () => {
  const tables = await db.$queryRaw<{ name: string | null }[]>`SELECT to_regclass('public."Product"')::text AS name`;
  expect(tables[0].name).not.toBeNull();
  adminId = (await db.user.findUniqueOrThrow({ where: { email: 'admin@example.test' } })).id;
  await db.$executeRaw`INSERT INTO "ProductCategory" (id, storefront, slug, name) VALUES (${categoryId}, 'JEWELI', ${categoryId}, 'حلقه')`;
});
afterAll(() => db.$disconnect());
async function insertProduct(values: { id?: string; sku?: string; slug?: string; storefront?: 'JEWELI' | 'TRAVEL_SHOP'; authorId?: string; mediaId?: string; price?: bigint }) {
  const id = values.id ?? crypto.randomUUID(); const sku = values.sku ?? id; const slug = values.slug ?? id;
  await db.$executeRaw`INSERT INTO "Product" (id, sku, storefront, "categoryId", slug, title, body, "createdById", "mediaId", "priceMinor", "updatedAt") VALUES (${id}, ${sku}, ${values.storefront ?? 'JEWELI'}::"ProductStorefront", ${categoryId}, ${slug}, 'نمونه', 'متن', ${values.authorId ?? adminId}, ${values.mediaId ?? null}, ${values.price ?? null}, NOW())`;
  return id;
}
test('product SKU and storefront slug cannot be duplicated', async () => {
  const sku = crypto.randomUUID(); const slug = crypto.randomUUID();
  await insertProduct({ sku, slug });
  await expect(insertProduct({ sku })).rejects.toMatchObject({ code: 'P2010', meta: { code: '23505' } });
  await expect(insertProduct({ slug })).rejects.toMatchObject({ code: 'P2010', meta: { code: '23505' } });
});
test('category context and identity/media foreign keys cannot be forged', async () => {
  await expect(insertProduct({ storefront: 'TRAVEL_SHOP' })).rejects.toThrow('foreign key constraint');
  await expect(insertProduct({ authorId: 'nonexistent-user' })).rejects.toThrow('foreign key constraint');
  await expect(insertProduct({ mediaId: 'nonexistent-media' })).rejects.toThrow('foreign key constraint');
});
test('exact bigint price persists and negative prices are rejected by the database', async () => {
  const id = await insertProduct({ price: 9007199254740993n });
  expect((await db.$queryRaw<{ priceMinor: bigint }[]>`SELECT "priceMinor" FROM "Product" WHERE id = ${id}`)[0].priceMinor).toBe(9007199254740993n);
  await expect(insertProduct({ price: -1n })).rejects.toThrow('check constraint');
});
test('product identity cannot be rewritten after creation', async () => {
  const id = await insertProduct({});
  await expect(db.$executeRaw`UPDATE "Product" SET sku = 'replaced-sku' WHERE id = ${id}`).rejects.toThrow('immutable');
  await expect(db.$executeRaw`UPDATE "Product" SET storefront = 'TRAVEL_SHOP' WHERE id = ${id}`).rejects.toThrow('immutable');
});
test('product revisions are append-only and publication cannot point to another product', async () => {
  const productId = await insertProduct({}); const otherId = await insertProduct({}); const revisionId = crypto.randomUUID();
  await db.$executeRaw`INSERT INTO "ProductRevision" (id, "productId", version, state, definition, "authorId") VALUES (${revisionId}, ${productId}, 1, 'Draft', '{}'::jsonb, ${adminId})`;
  await expect(db.$executeRaw`UPDATE "ProductRevision" SET definition = '{"tampered":true}'::jsonb WHERE id = ${revisionId}`).rejects.toThrow('append-only');
  await expect(db.$executeRaw`DELETE FROM "ProductRevision" WHERE id = ${revisionId}`).rejects.toThrow('append-only');
  await expect(db.$executeRaw`UPDATE "Product" SET "publishedRevisionId" = ${revisionId}, "publishedSlug" = slug, "publishedAt" = NOW() WHERE id = ${otherId}`).rejects.toThrow('foreign key constraint');
});
