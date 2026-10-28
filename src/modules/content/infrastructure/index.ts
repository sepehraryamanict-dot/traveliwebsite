import { db } from '../../../lib/db';
import { ContentManagementService } from '../application/service';
import { PreviewTokenService } from '../application/preview-service';
import { PrismaContentRepository } from './repository';
import { PrismaPreviewTokenRepository } from './preview-repository';
import { PrismaMediaRepository } from './media-repository';
import { revalidatePath } from 'next/cache';
import { contentPublicPath } from '../domain/pages';
import {invalidateDestinationConsumers} from '../../destinations/infrastructure';
export const contentService = new ContentManagementService(new PrismaContentRepository(db), async content => {
  const path = contentPublicPath(content.kind, content.slug);
  if(content.kind==='tours')await invalidateDestinationConsumers([]);
  if(content.kind==='page'&&content.slug==='contact'){
    revalidatePath('/fa','layout');
    revalidatePath('/[locale]','layout');
  }
  for (const target of new Set(['/fa', '/fa/search', '/sitemap.xml', ...(path ? [path] : []), ...(content.kind === 'page' ? [] : [`/fa/${content.kind}`])])) revalidatePath(target);
});
export const previewService = new PreviewTokenService(new PrismaPreviewTokenRepository(db));
export const mediaRepository = new PrismaMediaRepository(db);
