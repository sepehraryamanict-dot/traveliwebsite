import { db } from '../../../lib/db';
import { ContentManagementService } from '../application/service';
import { PreviewTokenService } from '../application/preview-service';
import { PrismaContentRepository } from './repository';
import { PrismaPreviewTokenRepository } from './preview-repository';
import { PrismaMediaRepository } from './media-repository';
export const contentService = new ContentManagementService(new PrismaContentRepository(db));
export const previewService = new PreviewTokenService(new PrismaPreviewTokenRepository(db));
export const mediaRepository = new PrismaMediaRepository(db);
