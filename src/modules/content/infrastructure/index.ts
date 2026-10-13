import { db } from '../../../lib/db';
import { ContentManagementService } from '../application/service';
import { PreviewTokenService } from '../application/preview-service';
import { PrismaContentRepository } from './repository';
import { PrismaPreviewTokenRepository } from './preview-repository';
import { PrismaMediaRepository } from './media-repository';
import { revalidatePath } from 'next/cache';
import { contentPublicPath } from '../domain/pages';
export const contentService = new ContentManagementService(new PrismaContentRepository(db), async content => {
  const path = contentPublicPath(content.kind, content.slug);
  for (const target of new Set(['/fa', '/fa/search', '/sitemap.xml', ...(path ? [path] : []), ...(content.kind === 'page' ? [] : [`/fa/${content.kind}`])])) revalidatePath(target);
});
export const previewService = new PreviewTokenService(new PrismaPreviewTokenRepository(db));
export const mediaRepository = new PrismaMediaRepository(db);
