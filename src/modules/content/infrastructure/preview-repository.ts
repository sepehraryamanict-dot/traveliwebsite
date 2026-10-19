import type { PrismaClient } from '@prisma/client';
import type { PreviewTokenRepository } from '../application/preview-service';
export class PrismaPreviewTokenRepository implements PreviewTokenRepository {
  constructor(private database: PrismaClient) {}
  async store(tokenHash: string, contentId: string, expiresAt: Date) { await this.database.previewToken.create({ data: { tokenHash, contentId, expiresAt } }); }
  async get(tokenHash: string) { return this.database.previewToken.findUnique({ where: { tokenHash } }); }
  async revoke(tokenHash: string) { await this.database.previewToken.updateMany({ where: { tokenHash }, data: { revokedAt: new Date() } }); }
}
