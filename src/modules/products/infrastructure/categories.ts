import type { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import {bumpPublicReadVersion} from '../../operations/public-read-version';
import type {PublicReadSource} from '../../operations/public-read-cache';
const taxonomy = z.array(z.object({ id: z.string().min(1).max(120).regex(/^[a-zA-Z0-9_-]+$/), storefront: z.enum(['JEWELI', 'TRAVEL_SHOP', 'SOUVENIR_SHOP']), slug: z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), name: z.string().trim().min(1).max(180), parentId:z.string().min(1).max(120).nullable().optional(), sortOrder:z.number().int().min(0).max(10000).optional() }).strict()).min(1).max(100).refine(rows => new Set(rows.map(row => row.id)).size === rows.length && new Set(rows.map(row => `${row.storefront}:${row.slug}`)).size === rows.length, 'Duplicate category identity');
export async function provisionCatalogCategories(database: PrismaClient, input: unknown) {
  const categories = taxonomy.parse(input);
  return database.$transaction(async tx => {
    // Serialize all operator taxonomy changes, including validation of stored rows.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(73119, 1)`;
    const stored=await tx.productCategory.findMany();
    const resulting=new Map(stored.map(row=>[row.id,row]));
    const normalized=categories.map(category=>{
      const current=resulting.get(category.id);
      if((current&&(current.storefront!==category.storefront||current.slug!==category.slug))||stored.some(row=>row.storefront===category.storefront&&row.slug===category.slug&&row.id!==category.id))throw new Error('CATEGORY_IDENTITY_CONFLICT');
      const value={...category,parentId:category.parentId===undefined?(current?.parentId??null):category.parentId,sortOrder:category.sortOrder??current?.sortOrder??0};
      resulting.set(category.id,{...current,...value} as typeof stored[number]); return value;
    });
    for(const row of resulting.values()) if(row.parentId) {
      const parent=resulting.get(row.parentId);
      if(!parent||parent.id===row.id||parent.storefront!==row.storefront||parent.parentId)throw new Error('INVALID_CATEGORY_GRAPH');
    }
    let changed = 0;const changedSources=new Set<PublicReadSource>();
    for (const category of normalized.sort((a,b)=>Number(!!a.parentId)-Number(!!b.parentId))) {
      const current = await tx.productCategory.findUnique({ where: { id: category.id } });
      const slugOwner = await tx.productCategory.findUnique({ where: { storefront_slug: { storefront: category.storefront, slug: category.slug } } });
      if ((current && (current.storefront !== category.storefront || current.slug !== category.slug)) || (slugOwner && slugOwner.id !== category.id)) throw new Error('CATEGORY_IDENTITY_CONFLICT');
      if (!current || current.name !== category.name || current.parentId!==category.parentId || current.sortOrder!==category.sortOrder) {
        await tx.productCategory.upsert({ where: { id: category.id }, create: category, update: { name: category.name,parentId:category.parentId,sortOrder:category.sortOrder } });
        await tx.auditEvent.create({ data: { action: 'catalog.category.provisioned', resourceId: category.id, metadata: { storefront: category.storefront, slug: category.slug, source: 'operator-configuration' } } });
        changed++;changedSources.add(`taxonomy:fa:${category.storefront}`);
      }
    }
    for(const source of changedSources)await bumpPublicReadVersion(tx,source);
    return { configured: categories.length, changed };
  });
}
