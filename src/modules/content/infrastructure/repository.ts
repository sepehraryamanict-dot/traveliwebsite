import type { PrismaClient } from '@prisma/client';
import type { ContentRepository, ContentInput, ContentDocument } from '../application/service';
export class PrismaContentRepository implements ContentRepository {
  constructor(private database: PrismaClient) {}
  async create(actorId: string, input: ContentInput): Promise<ContentDocument> {
    return this.database.$transaction(async tx => {
      const content = await tx.content.create({ data: { ...input, createdById: actorId } });
      await tx.contentRevision.create({ data: { contentId: content.id, version: 1, title: input.title, body: input.body, state: 'Draft', authorId: actorId } });
      await tx.auditEvent.create({ data: { actorId, action: 'content.created', resourceId: content.id } });
      return content as ContentDocument;
    });
  }
  async get(id: string): Promise<ContentDocument> { return await this.database.content.findUniqueOrThrow({ where: { id } }) as ContentDocument; }
  async mutate(actorId: string, id: string, expectedVersion: number, values: { title?: string; body?: string; state: string }): Promise<ContentDocument> {
    return this.database.$transaction(async tx => {
      const result = await tx.content.updateMany({ where: { id, version: expectedVersion }, data: { ...values, version: { increment: 1 } } });
      if (!result.count) throw new Error('CONFLICT');
      const content = await tx.content.findUniqueOrThrow({ where: { id } });
      await tx.contentRevision.create({ data: { contentId: id, version: content.version, title: content.title, body: content.body, state: content.state, authorId: actorId } });
      if (values.state === 'Published') await tx.content.update({ where: { id }, data: { publishedTitle: content.title, publishedBody: content.body, publishedAt: new Date(), publishedRevision: content.version } });
      if (values.state === 'Archived') await tx.content.update({ where: { id }, data: { publishedTitle: null, publishedBody: null, publishedAt: null, publishedRevision: null } });
      await tx.auditEvent.create({ data: { actorId, action: `content.${values.title ? 'revised' : values.state}`, resourceId: id, metadata: { version: content.version } } });
      return content as ContentDocument;
    });
  }
  async published(locale: string): Promise<ContentDocument[]> {
    if (locale !== 'fa') return [];
    const rows = await this.database.content.findMany({ where: { locale, publishedTitle: { not: null } }, orderBy: { publishedAt: 'desc' } });
    return rows.map(row => ({ id: row.id, kind: row.kind, locale: row.locale, slug: row.slug, title: row.publishedTitle!, body: row.publishedBody!, state: 'Published', version: row.publishedRevision!, publishedAt: row.publishedAt! })) as ContentDocument[];
  }
}
