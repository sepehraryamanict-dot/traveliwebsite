import { cache } from 'react';
import { db } from '../../../lib/db';
import { logEvent, correlationId } from '../../../lib/observability/logging';
import type { PageSlug } from '../domain/pages';
export type PublishedSitePage = { id: string; title: string; body: string; publishedAt: Date; revision: number };
export const readSitePage = cache(async (slug: PageSlug): Promise<{ page: PublishedSitePage | null; unavailable: boolean }> => {
  try {
    const row = await db.content.findUnique({ where: { locale_kind_slug: { locale: 'fa', kind: 'page', slug } }, select: { id: true, publishedTitle: true, publishedBody: true, publishedAt: true, publishedRevision: true } });
    const page = row?.publishedTitle && row.publishedBody && row.publishedAt && row.publishedRevision !== null ? { id: row.id, title: row.publishedTitle, body: row.publishedBody, publishedAt: row.publishedAt, revision: row.publishedRevision } : null;
    return { page, unavailable: false };
  } catch { logEvent('error', 'content.page.unavailable', { requestId: correlationId(null) }); return { page: null, unavailable: true }; }
});
