import type { Prisma } from '@prisma/client';
import type { AccommodationDefinition } from '../domain/types';
import type { AccommodationMediaProvider } from '../media';
import { contentPublicPath } from '../../content/domain/pages';
import { narrativePath } from '../../narrative/domain/types';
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
      if (publishing && (!row.publishedRevisionId || !row.publishedAt || !row.publishedSlug)) throw new Error('UNPUBLISHED_LINK');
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
      const row = await tx.narrative.findFirst({ where: { id: item.id, kind: item.kind, locale: 'fa', publishedRevisionId: { not: null }, publishedAt: { not: null }, publishedSlug: { not: null } }, include: { publishedRevision: true } });
      const definition = row?.publishedRevision?.definition as { title?: unknown } | undefined;
      const href = row?.publishedSlug ? narrativePath(item.kind, row.publishedSlug) : null;
      if (href && typeof definition?.title === 'string') links.push({ title: definition.title, href });
    } else {
      const row = await tx.content.findFirst({ where: { id: item.id, kind: item.kind, locale: 'fa', publishedAt: { not: null }, publishedTitle: { not: null }, publishedBody: { not: null }, publishedRevision: { not: null } } });
      const href = row ? contentPublicPath(item.kind, row.slug) : null;
      if (href && row?.publishedTitle) links.push({ title: row.publishedTitle, href });
    }
  }
  return links;
}
