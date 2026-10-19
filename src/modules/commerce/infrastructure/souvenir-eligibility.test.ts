import { expect, it, vi } from 'vitest';
import type { PrismaClient } from '@prisma/client';
vi.mock('../../narrative/infrastructure/published', () => ({ readPublishedNarrativesUncached: async () => [{ links: [{ kind: 'product', id: 'souvenir' }] }] }));
import { availabilities } from './eligibility';
it('uses the existing commerce gates and Souvenir URL for an eligible published souvenir', async () => {
  const definition = { title: 'سوغات آزمایشی', sku: 'S-TEST', slug: 'test-souvenir', currency: 'IRR', storefront: 'SOUVENIR_SHOP', priceMinor: '1000', seedOnly: false };
  const row = { id: 'souvenir', sku: definition.sku, storefront: definition.storefront, publishedSlug: definition.slug, publishedAt: new Date(), publishedRevisionId: 'revision', publishedRevision: { definition, state: 'Published' }, stock: { onHand: 2, reserved: 0, committed: 0 } };
  const client = { product: { findMany: async () => [row] } } as unknown as PrismaClient;
  expect((await availabilities(client, ['souvenir'])).get('souvenir')).toMatchObject({ canAdd: true, product: { href: '/fa/souvenirs/test-souvenir' } });
  row.stock.onHand = 0;
  expect((await availabilities(client, ['souvenir'])).get('souvenir')?.canAdd).toBe(false);
  row.stock.onHand = 2; definition.seedOnly = true;
  vi.stubEnv('NODE_ENV', 'production');
  try { expect((await availabilities(client, ['souvenir'])).get('souvenir')?.canAdd).toBe(false); } finally { vi.unstubAllEnvs(); }
});
