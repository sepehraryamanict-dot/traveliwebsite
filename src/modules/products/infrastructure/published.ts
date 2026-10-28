import { db } from '../../../lib/db';
import type { Storefront, CatalogQuery, PublicProduct, ProductDefinition } from '../domain/types';
import type { Prisma,PrismaClient } from '@prisma/client';
import { catalogMediaProvider } from '../media';
import {resolveCatalogCategory} from '../domain/taxonomy';
import {visibleSupplyIds} from '../../partners/infrastructure/visibility';
type PublishedRow = {id:string;publishedAt:Date|null;publishedSlug:string|null;publishedRevision:{definition:Prisma.JsonValue}|null};
export function projectPublishedProduct(row: PublishedRow): PublicProduct | null {
  if (!row.publishedRevision || !row.publishedAt || !row.publishedSlug) return null;
  const snapshot = row.publishedRevision.definition as unknown as ProductDefinition;
  return { ...snapshot, id: row.id, publishedAt: row.publishedAt, ...(snapshot.mediaId ? { mediaUrl: `/api/catalog/${row.id}/media` } : {}) };
}
export async function publishedProducts(storefront: Storefront, query: CatalogQuery = { invalid: false },client:PrismaClient=db): Promise<PublicProduct[]> {
  if (query.invalid) return [];
  const category=resolveCatalogCategory(await client.productCategory.findMany({where:{storefront}}),storefront,query);
  if(category.invalid)return [];
  const rows = await client.product.findMany({ where: { storefront, publishedRevisionId: { not: null } }, include: { publishedRevision: true }, orderBy: { publishedAt: 'desc' } });
  const visible=await visibleSupplyIds(client,'PRODUCT',rows.map(r=>r.id));
  return rows.filter(r=>visible.has(r.id)).map(projectPublishedProduct).filter((item): item is PublicProduct => item !== null && (!category.slugs || category.slugs.includes(item.categorySlug)));
}
export async function publishedProduct(storefront: Storefront, slug: string,client:PrismaClient=db): Promise<PublicProduct | null> {
  const row = await client.product.findUnique({ where: { storefront_publishedSlug: { storefront, publishedSlug: slug } }, include: { publishedRevision: true } });
  return row&&(await visibleSupplyIds(client,'PRODUCT',[row.id])).has(row.id) ? projectPublishedProduct(row) : null;
}
export async function publishedProductMediaKey(id: string,client:PrismaClient=db): Promise<string | null> {
  if(!(await visibleSupplyIds(client,'PRODUCT',[id])).has(id))return null;
  const row = await client.product.findUnique({ where: { id }, include: { publishedRevision: true } });
  const snapshot = row ? projectPublishedProduct(row) : null;
  if (!snapshot?.mediaId) return null;
  const media = await client.mediaAsset.findFirst({ where: { id: snapshot.mediaId, visibility: 'public' } });
  return media && catalogMediaProvider.storefrontFor(media.storageKey) === snapshot.storefront ? media.storageKey : null;
}
