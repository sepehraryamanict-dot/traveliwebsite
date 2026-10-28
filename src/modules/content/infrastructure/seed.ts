import type { PrismaClient } from '@prisma/client';
import { ContentManagementService } from '../application/service';
import { PrismaContentRepository } from './repository';
export async function seedContent(database: PrismaClient, actorId: string) {
  const service = new ContentManagementService(new PrismaContentRepository(database));
  for (const input of [
    { title: 'خبر نمونه از دنیای سفر', body: 'این روایت نمونه برای محیط توسعه منتشر شده است و خبر واقعی محسوب نمی‌شود.', slug: 'sample-travel-news', kind: 'news' as const, locale: 'fa' as const },
    { title: 'پیشنهاد نمونه سفر به کویر', body: 'پیشنهاد آزمایشی برای نمایش تجربه سفر. رزرو یا خرید این سفر در این نسخه انجام نمی‌شود.', slug: 'sample-desert-trip', kind: 'tours' as const, locale: 'fa' as const },
  ]) {
    if (await database.content.findUnique({ where: { locale_kind_slug: { locale: input.locale, kind: input.kind, slug: input.slug } } })) continue;
    // Preserve the historical, explicitly labelled unscheduled offer fixture.
    if(input.kind==='tours'){
      await database.content.create({data:{...input,createdById:actorId,state:'Published',publishedTitle:input.title,publishedBody:input.body,publishedRevision:1,publishedAt:new Date()}});
      continue;
    }
    let content = await service.create({ id: actorId, roles: ['Admin'] }, input);
    for (const next of ['Internal Review', 'Approved', 'Published'] as const) content = await service.move({ id: actorId, roles: ['Admin'] }, content.id, content.version, next);
  }
}
