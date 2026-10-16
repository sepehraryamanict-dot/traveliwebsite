import type { PrismaClient } from '@prisma/client';
import { z } from 'zod';
const taxonomy = z.array(z.object({ id: z.string().min(1).max(120).regex(/^[a-zA-Z0-9_-]+$/), storefront: z.enum(['JEWELI', 'TRAVEL_SHOP', 'SOUVENIR_SHOP']), slug: z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), name: z.string().trim().min(1).max(180) }).strict()).min(1).max(100).refine(rows => new Set(rows.map(row => row.id)).size === rows.length && new Set(rows.map(row => `${row.storefront}:${row.slug}`)).size === rows.length, 'Duplicate category identity');
export async function provisionCatalogCategories(database: PrismaClient, input: unknown) {
  const categories = taxonomy.parse(input);
  return database.$transaction(async tx => {
    let changed = 0;
    for (const category of categories) {
      const current = await tx.productCategory.findUnique({ where: { id: category.id } });
      const slugOwner = await tx.productCategory.findUnique({ where: { storefront_slug: { storefront: category.storefront, slug: category.slug } } });
      if ((current && (current.storefront !== category.storefront || current.slug !== category.slug)) || (slugOwner && slugOwner.id !== category.id)) throw new Error('CATEGORY_IDENTITY_CONFLICT');
      if (!current || current.name !== category.name) {
        await tx.productCategory.upsert({ where: { id: category.id }, create: category, update: { name: category.name } });
        await tx.auditEvent.create({ data: { action: 'catalog.category.provisioned', resourceId: category.id, metadata: { storefront: category.storefront, slug: category.slug, source: 'operator-configuration' } } });
        changed++;
      }
    }
    return { configured: categories.length, changed };
  });
}
