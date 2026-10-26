import { Prisma,type PrismaClient } from '@prisma/client';
import { db } from '../../../lib/db';
import { accommodationSchema, publicDefinition, staySlug } from '../domain/validation';
import type { PublishedAccommodation, StayQuery } from '../domain/types';
import { accommodationMediaProvider, type AccommodationMediaProvider } from '../media';
import { resolveStayLinks } from './references';
import {publicSupplyPredicate,visibleSupplyIds} from '../../partners/infrastructure/visibility';
const published = { publishedRevisionId: { not: null }, publishedAt: { not: null }, publishedSlug: { not: null } } as const;
export async function publishedStaySitemapEntries(client: PrismaClient = db) {
  const rows=await client.accommodation.findMany({ where: published, select: { id:true,publishedSlug: true, publishedAt: true }, orderBy: { id: 'asc' } }),visible=await visibleSupplyIds(client,'STAY',rows.map(r=>r.id));
  return rows.filter(row => visible.has(row.id)&&staySlug.safeParse(row.publishedSlug).success).map(({publishedSlug,publishedAt})=>({publishedSlug,publishedAt}));
}
type Row = Prisma.AccommodationGetPayload<{ include: { publishedRevision: true } }>;
async function project(row: Row, client: PrismaClient): Promise<PublishedAccommodation | null> {
  const value = accommodationSchema.safeParse(row.publishedRevision?.definition);
  if (!value.success || !row.publishedAt || row.publishedRevision?.state !== 'Published' || row.publishedSlug !== value.data.slug) return null;
  return { ...publicDefinition(value.data), id: row.id, publishedAt: row.publishedAt, links: await resolveStayLinks(client, value.data.related) };
}
export async function readPublishedStays(query: StayQuery, client: PrismaClient = db): Promise<{ items: PublishedAccommodation[]; total: number; page: number; pageSize: 12 }> {
  if (query.invalid) return { items: [], total: 0, page: 1, pageSize: 12 };
  const filters=[Prisma.sql`s."publishedRevisionId" IS NOT NULL AND s."publishedAt" IS NOT NULL AND s."publishedSlug" IS NOT NULL`,await publicSupplyPredicate(client,'STAY',Prisma.sql`s.id`)];
  if(query.type)filters.push(Prisma.sql`s."publishedType"=${query.type}`);
  if(query.destination)filters.push(Prisma.sql`s."publishedDestinationSlug"=${query.destination}`);
  if(query.minCapacity)filters.push(Prisma.sql`s."publishedCapacity">=${query.minCapacity}`);
  if(query.amenities.length)filters.push(Prisma.sql`s."publishedAmenities" @> ARRAY[${Prisma.join(query.amenities)}]::text[]`);
  if(query.q){const pattern='%'+query.q.replace(/[\\%_]/g,'\\$&')+'%';filters.push(Prisma.sql`(s."publishedTitle" ILIKE ${pattern} OR s."publishedIntroduction" ILIKE ${pattern} OR s."publishedDestinationName" ILIKE ${pattern})`);}
  const where=Prisma.join(filters,' AND '),order=query.sort==='name'?Prisma.sql`s."publishedTitle" ASC,s.id ASC`:Prisma.sql`s."publishedAt" DESC,s.id ASC`;
  const {total,rows}=await client.$transaction(async tx=>{
   const [count]=await tx.$queryRaw<{total:number}[]>(Prisma.sql`SELECT count(*)::int AS total FROM "Accommodation" s WHERE ${where}`);
   const ids=await tx.$queryRaw<{id:string}[]>(Prisma.sql`SELECT s.id FROM "Accommodation" s WHERE ${where} ORDER BY ${order} LIMIT 12 OFFSET ${(query.page-1)*12}`);
   const found=await tx.accommodation.findMany({where:{id:{in:ids.map(r=>r.id)}},include:{publishedRevision:true}});
   return {total:count.total,rows:ids.map(r=>found.find(row=>row.id===r.id)!)};
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
  const values = await Promise.all(rows.map(row => project(row, client)));
  return { items: values.filter((value): value is PublishedAccommodation => value !== null), total, page: query.page, pageSize: 12 };
}
export async function readPublishedStay(slug: string, client: PrismaClient = db) {
  if (!staySlug.safeParse(slug).success) return null;
  const row = await client.accommodation.findFirst({ where: { ...published, publishedSlug: slug }, include: { publishedRevision: true } });
  return row&&(await visibleSupplyIds(client,'STAY',[row.id])).has(row.id) ? project(row, client) : null;
}
export async function publishedStayMedia(id: string, mediaId: string, client: PrismaClient = db, provider: AccommodationMediaProvider = accommodationMediaProvider) {
  if (id.length > 120 || mediaId.length > 120) return null;
  if(!(await visibleSupplyIds(client,'STAY',[id])).has(id))return null;
  const row = await client.accommodation.findFirst({ where: { ...published, id }, include: { publishedRevision: true } });
  const value = accommodationSchema.safeParse(row?.publishedRevision?.definition);
  if (!row || row.publishedRevision?.state !== 'Published' || !value.success || !value.data.media.some(item => item.mediaId === mediaId && item.rightsEvidence)) return null;
  const asset = await client.mediaAsset.findFirst({ where: { id: mediaId, visibility: 'public' } });
  if (!asset || !provider.supports(asset.storageKey)) return null;
  try { const file = await provider.read(asset.storageKey); return file.mimeType === asset.mimeType ? file : null; } catch { return null; }
}
