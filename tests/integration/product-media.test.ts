import { afterAll, expect, test, vi } from 'vitest';
import { db } from '../../src/lib/db';
import { seedProducts } from '../../src/modules/products/infrastructure/seed';
import { GET } from '../../src/app/api/catalog/[id]/media/route';
import { ProductManagementService } from '../../src/modules/products/application/service';
import { PrismaProductRepository } from '../../src/modules/products/infrastructure/repository';
const request = new Request('http://localhost:3000/api/catalog/id/media?key=protected/vip');
afterAll(() => db.$disconnect());
test('product seeds are repeatable, cannot overwrite an edited sample and refuse production', async () => {
  const actor = (await db.user.findUniqueOrThrow({ where: { email: 'admin@example.test' } })).id;
  await seedProducts(db, actor);
  const product = await db.product.findUnique({ where: { sku: 'JEWELI-SAMPLE-RING' } });
  expect(product).not.toBeNull(); if (!product) return;
  expect(product.seedOnly).toBe(true);
  expect(product.publishedAt).not.toBeNull();
  const revisions = await db.productRevision.count({ where: { productId: product.id } });
  await db.product.update({ where: { id: product.id }, data: { title: 'عنوان مدیر محفوظ بماند' } });
  await seedProducts(db, actor);
  expect((await db.product.findUniqueOrThrow({ where: { id: product.id } })).title).toBe('عنوان مدیر محفوظ بماند');
  expect(await db.productRevision.count({ where: { productId: product.id } })).toBe(revisions);
  try { vi.stubEnv('NODE_ENV', 'production'); await expect(seedProducts(db, actor)).rejects.toThrow('disabled in production'); } finally { vi.unstubAllEnvs(); }
});
test('catalog media rejects unpublished and missing IDs, ignores supplied storage keys and stops after withdrawal', async () => {
  const actor = await db.user.findUniqueOrThrow({ where: { email: 'admin@example.test' } });
  await seedProducts(db, actor.id);
  const live = await db.product.findUnique({ where: { sku: 'TRAVEL-SAMPLE-TENT' } });
  const draft = await db.product.findUnique({ where: { sku: 'JEWELI-DRAFT-PENDANT' } });
  expect(live).not.toBeNull(); expect(draft).not.toBeNull(); if (!live || !draft) return;
  expect((await GET(request, { params: Promise.resolve({ id: draft.id }) })).status).toBe(404);
  expect((await GET(request, { params: Promise.resolve({ id: 'missing' }) })).status).toBe(404);
  const response = await GET(request, { params: Promise.resolve({ id: live.id }) });
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(response.headers.get('x-content-type-options')).toBe('nosniff');
  expect(response.headers.get('content-security-policy')).toContain("default-src 'none'");
  expect(await response.text()).not.toContain('protected/vip');
  await new ProductManagementService(new PrismaProductRepository(db), 'IRR').move({ id: actor.id, roles: ['Admin'] }, live.id, live.version, 'Archived');
  expect((await GET(request, { params: Promise.resolve({ id: live.id }) })).status).toBe(404);
});
