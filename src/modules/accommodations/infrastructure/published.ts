import type { Prisma, PrismaClient } from '@prisma/client';
import { db } from '../../../lib/db';
import { accommodationSchema, publicDefinition, staySlug } from '../domain/validation';
import type { PublishedAccommodation, StayQuery } from '../domain/types';
import { accommodationMediaProvider, type AccommodationMediaProvider } from '../media';
import { resolveStayLinks } from './references';
const published = { publishedRevisionId: { not: null }, publishedAt: { not: null }, publishedSlug: { not: null } } as const;
export async function publishedStaySitemapEntries(client: PrismaClient = db) {
  return (await client.accommodation.findMany({ where: published, select: { publishedSlug: true, publishedAt: true }, orderBy: { id: 'asc' } })).filter(row => staySlug.safeParse(row.publishedSlug).success);
}
type Row = Prisma.AccommodationGetPayload<{ include: { publishedRevision: true } }>;
async function project(row: Row, client: PrismaClient): Promise<PublishedAccommodation | null> {
  const value = accommodationSchema.safeParse(row.publishedRevision?.definition);
  if (!value.success || !row.publishedAt || row.publishedRevision?.state !== 'Published' || row.publishedSlug !== value.data.slug) return null;
  return { ...publicDefinition(value.data), id: row.id, publishedAt: row.publishedAt, links: await resolveStayLinks(client, value.data.related) };
}
export async function readPublishedStays(query: StayQuery, client: PrismaClient = db): Promise<{ items: PublishedAccommodation[]; total: number; page: number; pageSize: 12 }> {
  if (query.invalid) return { items: [], total: 0, page: 1, pageSize: 12 };
  const where: Prisma.AccommodationWhereInput = { ...published,
    ...(query.type ? { publishedType: query.type } : {}), ...(query.destination ? { publishedDestinationSlug: query.destination } : {}),
    ...(query.minCapacity ? { publishedCapacity: { gte: query.minCapacity } } : {}), ...(query.amenities.length ? { publishedAmenities: { hasEvery: query.amenities } } : {}),
    ...(query.q ? { OR: ['publishedTitle', 'publishedIntroduction', 'publishedDestinationName'].map(key => ({ [key]: { contains: query.q, mode: 'insensitive' } })) } : {}),
  };
  const [total, rows] = await client.$transaction([client.accommodation.count({ where }), client.accommodation.findMany({ where, include: { publishedRevision: true }, orderBy: query.sort === 'name' ? [{ publishedTitle: 'asc' }, { id: 'asc' }] : [{ publishedAt: 'desc' }, { id: 'asc' }], skip: (query.page - 1) * 12, take: 12 })]);
  const values = await Promise.all(rows.map(row => project(row, client)));
  return { items: values.filter((value): value is PublishedAccommodation => value !== null), total, page: query.page, pageSize: 12 };
}
export async function readPublishedStay(slug: string, client: PrismaClient = db) {
  if (!staySlug.safeParse(slug).success) return null;
  const row = await client.accommodation.findFirst({ where: { ...published, publishedSlug: slug }, include: { publishedRevision: true } });
  return row ? project(row, client) : null;
}
export async function publishedStayMedia(id: string, mediaId: string, client: PrismaClient = db, provider: AccommodationMediaProvider = accommodationMediaProvider) {
  if (id.length > 120 || mediaId.length > 120) return null;
  const row = await client.accommodation.findFirst({ where: { ...published, id }, include: { publishedRevision: true } });
  const value = accommodationSchema.safeParse(row?.publishedRevision?.definition);
  if (!row || row.publishedRevision?.state !== 'Published' || !value.success || !value.data.media.some(item => item.mediaId === mediaId && item.rightsEvidence)) return null;
  const asset = await client.mediaAsset.findFirst({ where: { id: mediaId, visibility: 'public' } });
  if (!asset || !provider.supports(asset.storageKey)) return null;
  try { const file = await provider.read(asset.storageKey); return file.mimeType === asset.mimeType ? file : null; } catch { return null; }
}
