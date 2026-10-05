import { db } from '../../../lib/db';
import { ContentManagementService } from '../application/service';
import { PreviewTokenService } from '../application/preview-service';
import { PrismaContentRepository } from './repository';
import { PrismaPreviewTokenRepository } from './preview-repository';
import { PrismaMediaRepository } from './media-repository';
import { revalidatePath } from 'next/cache';
export const contentService = new ContentManagementService(new PrismaContentRepository(db), async content => {
  for (const path of ['/fa', `/fa/${content.kind}`, `/fa/${content.kind}/${content.slug}`, '/sitemap.xml']) revalidatePath(path);
});
export const previewService = new PreviewTokenService(new PrismaPreviewTokenRepository(db));
export const mediaRepository = new PrismaMediaRepository(db);
