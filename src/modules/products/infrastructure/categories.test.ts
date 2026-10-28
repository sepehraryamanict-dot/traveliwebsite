import { expect, test } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import { provisionCatalogCategories } from './categories';

test('provisions a Souvenir category with its own storefront identity', async () => {
  const created: unknown[] = [];
  const tx = {
    $executeRaw: async () => 0,
    $queryRaw: async () => [{available:false}],
    productCategory: {
      findMany: async () => [],
      findUnique: async () => null,
      upsert: async ({ create }: { create: unknown }) => { created.push(create); },
    },
    auditEvent: { create: async () => undefined },
  };
  const database = { $transaction: async (run: (client: typeof tx) => Promise<unknown>) => run(tx) } as unknown as PrismaClient;
  const category = { id: 'souvenir-handcrafts', storefront: 'SOUVENIR_SHOP', slug: 'handcrafts', name: 'صنایع دستی' };

  expect(await provisionCatalogCategories(database, [category])).toEqual({ configured: 1, changed: 1 });
  expect(created).toEqual([{...category,parentId:null,sortOrder:0}]);
});
