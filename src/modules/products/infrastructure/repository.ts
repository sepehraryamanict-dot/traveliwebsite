import { Prisma, type PrismaClient } from '@prisma/client';
import {syncPublicSearchSource} from '../../search/infrastructure/search-projection';
import type { ProductRepository, ProductChange } from '../application/repository';
import type { ProductInput, ProductEditInput, ProductDocument, ProductDefinition, SouvenirProvenance, Storefront } from '../domain/types';
import type { ContentState } from '../../content/domain/workflow';
import { catalogMediaProvider } from '../media';
import {validateCityPlaceIds} from '../../destinations/infrastructure/geography';
import {syncPublishedPlaceLinks,clearPublishedPlaceLinks} from '../../destinations/infrastructure/publication-links';
type Row = Prisma.ProductGetPayload<{ include: { category: true; souvenirProfile: true } }>;
const include = { category: true, souvenirProfile: true } as const;
function profileFields(value: SouvenirProvenance) {
  return { destinationPlaceIds:value.destinationPlaceIds??[],destinationSlug: value.destinationSlug, destinationName: value.destinationName, maker: value.maker, originStory: value.originStory,
    productionMethod: value.productionMethod, kind: value.kind, authenticityStatus: value.authenticityStatus,
    authenticityEvidence: value.authenticityEvidence ?? null, food: value.food ? value.food : Prisma.DbNull };
}
function profileDefinition(row: Row): SouvenirProvenance | undefined {
  const profile = row.souvenirProfile;
  if (!profile) return undefined;
  return { destinationPlaceIds:profile.destinationPlaceIds,destinationSlug: profile.destinationSlug, destinationName: profile.destinationName, maker: profile.maker,
    originStory: profile.originStory, productionMethod: profile.productionMethod, kind: profile.kind as SouvenirProvenance['kind'],
    authenticityStatus: profile.authenticityStatus as SouvenirProvenance['authenticityStatus'],
    ...(profile.authenticityEvidence ? { authenticityEvidence: profile.authenticityEvidence } : {}),
    ...(profile.food ? { food: profile.food as SouvenirProvenance['food'] } : {}) };
}
function definition(row: Row): ProductDefinition {
  return { sku: row.sku, storefront: row.storefront, categoryId: row.categoryId, categorySlug: row.category.slug, categoryName: row.category.name,
    title: row.title, body: row.body, slug: row.slug, specifications: row.specifications as ProductDefinition['specifications'], currency: row.currency,
    ...(row.priceMinor !== null ? { priceMinor: row.priceMinor.toString() } : {}), ...(row.mediaId ? { mediaId: row.mediaId } : {}),
    ...(row.brand ? { brand: row.brand } : {}), ...(row.warranty ? { warranty: row.warranty } : {}),
    ...(row.souvenirProfile ? { souvenir: profileDefinition(row) } : {}), seedOnly: row.seedOnly };
}
export {definition as productRevisionDefinition};
/** Shared publication checks for both the legacy publisher and the exact approved partner path. */
export async function validateProductPublication(tx:Prisma.TransactionClient,row:Row){
 await validateReferences(tx,row.storefront,{categoryId:row.categoryId,mediaId:row.mediaId??undefined});
 if(row.storefront==='SOUVENIR_SHOP'){
  const profile=row.souvenirProfile;if(!profile)throw new Error('MISSING_SOUVENIR_PROVENANCE');
  await validateCityPlaceIds(tx,profile.destinationPlaceIds);
  if(profile.kind==='FOOD'){const food=profile.food as SouvenirProvenance['food'];if(!food?.ingredients||!food.allergens||!food.netWeight||!food.bestBeforeOrShelfLife)throw new Error('INCOMPLETE_FOOD_INFORMATION');}
 }
}
function document(row: Row): ProductDocument { return { ...definition(row), id: row.id, state: row.state as ContentState, version: row.version, publishedAt: row.publishedAt, publishedSlug: row.publishedSlug }; }
function fields(input: ProductEditInput) { return { categoryId: input.categoryId, slug: input.slug, title: input.title, body: input.body, specifications: input.specifications,
  priceMinor: input.priceMinor === undefined ? null : BigInt(input.priceMinor), currency: input.currency, mediaId: input.mediaId ?? null, brand: input.brand ?? null, warranty: input.warranty ?? null }; }
async function validateReferences(tx: Prisma.TransactionClient, storefront: Storefront, input: Pick<ProductEditInput, 'categoryId' | 'mediaId'>) {
  if (!await tx.productCategory.findUnique({ where: { id_storefront: { id: input.categoryId, storefront } } })) throw new Error('INVALID_CATEGORY');
  if (input.mediaId) { const media = await tx.mediaAsset.findFirst({ where: { id: input.mediaId, visibility: 'public' } }); if (!media || catalogMediaProvider.storefrontFor(media.storageKey) !== storefront) throw new Error('INVALID_MEDIA'); }
}
function mapped(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') throw new Error('DUPLICATE_PRODUCT');
    if (error.code === 'P2025') throw new Error('NOT_FOUND');
  }
  throw error;
}
export class PrismaProductRepository implements ProductRepository {
  constructor(private database: PrismaClient) {}
  async get(id: string): Promise<ProductDocument> { try { return document(await this.database.product.findUniqueOrThrow({ where: { id }, include })); } catch (error) { return mapped(error); } }
  async list(storefront?: Storefront): Promise<ProductDocument[]> { return (await this.database.product.findMany({ where: { storefront }, include, orderBy: { updatedAt: 'desc' } })).map(document); }
  async create(actorId: string, input: ProductInput): Promise<ProductDocument> {
    try { return await this.database.$transaction(async tx => {
      await validateReferences(tx, input.storefront, input);
      await validateCityPlaceIds(tx,input.souvenir?.destinationPlaceIds??[]);
      const row = await tx.product.create({ data: { ...fields(input), sku: input.sku, storefront: input.storefront, createdById: actorId,
        ...(input.souvenir ? { souvenirProfile: { create: profileFields(input.souvenir) } } : {}) }, include });
      await tx.productRevision.create({ data: { productId: row.id, version: 1, state: 'Draft', authorId: actorId, definition: definition(row) as unknown as Prisma.InputJsonValue } });
      await tx.auditEvent.create({ data: { actorId, action: 'product.created', resourceId: row.id, metadata: { version: 1 } } });
      return document(row);
    }); } catch (error) { return mapped(error); }
  }
  async mutate(actorId: string, id: string, expectedVersion: number, change: ProductChange): Promise<ProductDocument> {
    try { return await this.database.$transaction(async tx => {
      const current = await tx.product.findUniqueOrThrow({ where: { id } });
      if (current.version !== expectedVersion) throw new Error('CONFLICT');
      if(change.kind==='edit')await validateCityPlaceIds(tx,change.input.souvenir?.destinationPlaceIds??[]);
      if (change.kind === 'edit') await validateReferences(tx, current.storefront, change.input);
      if (change.kind === 'move' && change.next === 'Published') {
        await validateProductPublication(tx,await tx.product.findUniqueOrThrow({where:{id},include}));
      }
      const updated = await tx.product.updateMany({ where: { id, version: expectedVersion }, data: { ...(change.kind === 'edit' ? { ...fields(change.input), state: 'Draft' } : { state: change.next }), version: { increment: 1 } } });
      if (updated.count !== 1) throw new Error('CONFLICT');
      if (change.kind === 'edit' && change.input.souvenir) await tx.souvenirProfile.upsert({ where: { productId: id },
        create: { productId: id, ...profileFields(change.input.souvenir) }, update: profileFields(change.input.souvenir) });
      const row = await tx.product.findUniqueOrThrow({ where: { id }, include });
      const revision = await tx.productRevision.create({ data: { productId: id, version: row.version, state: row.state, authorId: actorId, definition: definition(row) as unknown as Prisma.InputJsonValue } });
      if (change.kind === 'move' && change.next === 'Published') await tx.product.update({ where: { id }, data: { publishedRevisionId: revision.id, publishedSlug: row.slug, publishedAt: new Date() } });
      if (change.kind === 'move' && change.next === 'Archived') await tx.product.update({ where: { id }, data: { publishedRevisionId: null, publishedSlug: null, publishedAt: null } });
      if(change.kind==='move'&&change.next==='Published'&&row.storefront==='SOUVENIR_SHOP')await syncPublishedPlaceLinks(tx,{kind:'souvenir',id,revisionId:revision.id},row.souvenirProfile?.destinationPlaceIds??[]);
      if(change.kind==='move'&&change.next==='Archived')await clearPublishedPlaceLinks(tx,'souvenir',id);
      await tx.auditEvent.create({ data: { actorId, action: `product.${change.kind === 'edit' ? 'revised' : change.next}`, resourceId: id, metadata: { version: row.version } } });
      await syncPublicSearchSource(tx,'product',id);
      return document(await tx.product.findUniqueOrThrow({ where: { id }, include }));
    }); } catch (error) { return mapped(error); }
  }
}
