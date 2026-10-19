import type { PrismaClient } from '@prisma/client';
import type { MediaRepository } from '../application/media-repository';
export class PrismaMediaRepository implements MediaRepository {
  constructor(private database: PrismaClient) {}
  async list() { return this.database.mediaAsset.findMany({ select: { id: true, alt: true, mimeType: true, visibility: true } }); }
}
