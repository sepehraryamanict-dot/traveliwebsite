import { afterAll, describe, expect, it } from 'vitest';
import { db } from '../../src/lib/db';
import { ContentManagementService } from '../../src/modules/content/application/service';
import { PrismaContentRepository } from '../../src/modules/content/infrastructure/repository';
afterAll(() => db.$disconnect());
describe('CMS persistence', () => {
  it('keeps drafts private, rejects stale edits and records publication evidence', async () => {
    const actor = await db.user.findUniqueOrThrow({ where: { email: 'admin@example.test' } });
    const service = new ContentManagementService(new PrismaContentRepository(db));
    const context = { id: actor.id, roles: ['Admin'] };
    const content = await service.create(context, { title: 'خبر سفر', body: 'روایت فارسی', slug: `news-${crypto.randomUUID()}`, kind: 'news', locale: 'fa' });
    expect((await service.published('fa')).some(item => item.id === content.id)).toBe(false);
    const edited = await service.edit(context, content.id, 1, { title: 'خبر تازه', body: 'روایت جدید' });
    await expect(service.edit(context, content.id, 1, { title: 'ویرایش کهنه', body: 'نباید ذخیره شود' })).rejects.toThrow('CONFLICT');
    let version = edited.version;
    for (const next of ['Internal Review', 'Approved', 'Published'] as const) {
      version = (await service.move(context, content.id, version, next)).version;
    }
    expect((await service.published('fa')).find(item => item.id === content.id)?.title).toBe('خبر تازه');
    const draft = await service.edit(context, content.id, version, { title: 'پیش‌نویس بعدی', body: 'محرمانه' });
    expect((await service.published('fa')).find(item => item.id === content.id)?.title).toBe('خبر تازه');
    expect(await service.published('en')).toEqual([]);
    expect(await db.auditEvent.count({ where: { resourceId: content.id } })).toBe(6);
    await expect(service.move(context, content.id, version, 'Archived')).rejects.toThrow('CONFLICT');
    await service.move(context, content.id, draft.version, 'Archived');
    expect((await service.published('fa')).some(item => item.id === content.id)).toBe(false);
  });
  it('persists the selected media through the repository boundary', async () => {
    const admin = await db.user.findUniqueOrThrow({ where: { email: 'admin@example.test' } });
    const media = await db.mediaAsset.create({ data: { storageKey: `local-${crypto.randomUUID()}`, mimeType: 'image/svg+xml', alt: 'رسانه محلی' } });
    const service = new ContentManagementService(new PrismaContentRepository(db));
    const input = { title: 'خبر تصویری', body: 'متن', slug: `media-${crypto.randomUUID()}`, kind: 'news' as const, locale: 'fa' as const, mediaId: media.id };
    const content = await service.create({ id: admin.id, roles: ['Admin'] }, input);
    expect((await db.content.findUniqueOrThrow({ where: { id: content.id } })).mediaId).toBe(media.id);
  });
});
