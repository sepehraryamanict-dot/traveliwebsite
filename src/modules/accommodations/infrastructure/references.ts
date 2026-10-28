import type { Prisma } from '@prisma/client';
import type { AccommodationDefinition } from '../domain/types';
import type { AccommodationMediaProvider } from '../media';
import { contentPublicPath } from '../../content/domain/pages';
import { narrativePath } from '../../narrative/domain/types';
import { narrativeInput } from '../../narrative/domain/validation';
import {visibleSupplyIds} from '../../partners/infrastructure/visibility';
const liveNarrative = { publishedRevisionId: { not: null }, publishedAt: { not: null }, publishedSlug: { not: null }, locale: 'fa' } as const;
async function publishedNarrativeLink(tx: Prisma.TransactionClient, id: string, kind: 'JOURNEY' | 'EXPERIENCE') {
  const row = await tx.narrative.findFirst({ where: { id, kind, ...liveNarrative }, include: { publishedRevision: true } });
  const value = narrativeInput.safeParse(row?.publishedRevision?.definition);
  if (!row || row.publishedRevision?.state !== 'Published' || !value.success || value.data.kind !== kind || value.data.slug !== row.publishedSlug) return null;
  if (kind === 'EXPERIENCE') {
    const parents = await tx.narrative.findMany({ where: { id: { in: value.data.journeyIds }, kind: 'JOURNEY', ...liveNarrative }, include: { publishedRevision: true } });
    if (!parents.some(parent => { const parsed = narrativeInput.safeParse(parent.publishedRevision?.definition); return parent.publishedRevision?.state === 'Published' && parsed.success && parsed.data.kind === 'JOURNEY' && parsed.data.slug === parent.publishedSlug; })) return null;
  }
  const href = narrativePath(kind, value.data.slug);
  return href ? { title: value.data.title, href } : null;
}
export async function validateReferences(tx: Prisma.TransactionClient, value: AccommodationDefinition, publishing: boolean, media: AccommodationMediaProvider) {
  for (const item of value.media) {
    const asset = await tx.mediaAsset.findFirst({ where: { id: item.mediaId, visibility: 'public' } });
    if (!asset || !media.supports(asset.storageKey)) throw new Error('INVALID_MEDIA');
    try { const file = await media.read(asset.storageKey); if (file.mimeType !== asset.mimeType) throw new Error('INVALID_MEDIA'); } catch { throw new Error('INVALID_MEDIA'); }
  }
  for (const item of value.related) {
    if (item.kind === 'JOURNEY' || item.kind === 'EXPERIENCE') {
      const row = await tx.narrative.findFirst({ where: { id: item.id, kind: item.kind, locale: 'fa' } });
      if (!row) throw new Error('INVALID_LINK');
      if (publishing && !await publishedNarrativeLink(tx, item.id, item.kind)) throw new Error('UNPUBLISHED_LINK');
    } else {
      const row = await tx.content.findFirst({ where: { id: item.id, kind: item.kind, locale: 'fa' } });
      if (!row) throw new Error('INVALID_LINK');
      if (publishing && (!row.publishedAt || !row.publishedTitle || row.publishedBody === null || row.publishedRevision === null)) throw new Error('UNPUBLISHED_LINK');
    }
  }
}
export async function resolveStayLinks(tx: Prisma.TransactionClient, related: AccommodationDefinition['related']) {
  const links: { title: string; href: string }[] = [];
  for (const item of related) {
    if (item.kind === 'JOURNEY' || item.kind === 'EXPERIENCE') {
      const link = await publishedNarrativeLink(tx, item.id, item.kind);
      if (link) links.push(link);
    } else {
      const row = await tx.content.findFirst({ where: { id: item.id, kind: item.kind, locale: 'fa', publishedAt: { not: null }, publishedTitle: { not: null }, publishedBody: { not: null }, publishedRevision: { not: null } } });
      const visible=row&&(item.kind!=='tours'||(await visibleSupplyIds(tx,'TOUR',[row.id])).has(row.id));
      const href = visible ? contentPublicPath(item.kind, row.slug) : null;
      if (href && row?.publishedTitle) links.push({ title: row.publishedTitle, href });
    }
  }
  return links;
}
