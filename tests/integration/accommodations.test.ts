import { afterAll, beforeAll, expect, test } from 'vitest';
import { db } from '../../src/lib/db';
import { AccommodationService } from '../../src/modules/accommodations/application/service';
import { PrismaAccommodationRepository } from '../../src/modules/accommodations/infrastructure/repository';
import { readPublishedStay, readPublishedStays, publishedStayMedia, publishedStaySitemapEntries } from '../../src/modules/accommodations/infrastructure/published';
import { parseStayQuery } from '../../src/modules/accommodations/domain/validation';
import type { AccommodationActor } from '../../src/modules/accommodations/domain/types';
const provider = { supports: (key: string) => key.startsWith('stays/test-'), read: async () => ({ body: new Uint8Array([82, 73, 70, 70]), mimeType: 'image/webp' }) };
const service = new AccommodationService(new PrismaAccommodationRepository(db, provider));
let actor: AccommodationActor;
const run = `acc-${crypto.randomUUID()}`;
const input = (extra = {}) => ({ title: 'اقامتگاه آزمون کاشان', slug: `${run}-${crypto.randomUUID()}`, type: 'ECO_LODGE', introduction: 'صرفاً داده آزمون یکپارچگی', destinationName: 'کاشان', destinationSlug: 'kashan', sourceDescription: 'فیکسچر آزمون', checkedDate: '2026-01-01', amenities: ['WIFI', 'PARKING'], capacity: 4, ...extra });
beforeAll(async () => { actor = { id: (await db.user.findUniqueOrThrow({ where: { email: 'admin@example.test' } })).id, roles: ['Admin'] }; });
afterAll(() => db.$disconnect());
async function publish(values = input()) {
  let item = await service.create(actor, values);
  for (const state of ['Internal Review', 'Approved', 'Published'] as const) item = await service.move(actor, item.id, item.version, state);
  return item;
}
test('draft edits cannot change published search, filters, slug or public fields; archive withdraws', async () => {
  const values = input(); const item = await publish(values);
  const edited = await service.edit(actor, item.id, item.version, { ...values, title: 'عنوان محرمانه', type: 'VILLA', destinationSlug: 'tehran', capacity: 1, amenities: [] });
  expect(await readPublishedStay(values.slug, db)).toMatchObject({ title: values.title, type: 'ECO_LODGE', capacity: 4 });
  const found = await readPublishedStays(parseStayQuery({ q: 'کاشان', destination: 'kashan', type: 'ECO_LODGE', minCapacity: '4', amenity: ['WIFI', 'PARKING'] }), db);
  expect(found.items.some(value => value.id === item.id)).toBe(true);
  expect((await readPublishedStays(parseStayQuery({ q: 'عنوان محرمانه' }), db)).total).toBe(0);
  await service.move(actor, item.id, edited.version, 'Archived');
  expect(await readPublishedStay(values.slug, db)).toBeNull();
  expect((await publishedStaySitemapEntries(db)).some(row => row.publishedSlug === values.slug)).toBe(false);
});
test('an experience loses related-link eligibility when its last public journey is withdrawn', async () => {
  async function narrative(kind: 'JOURNEY' | 'EXPERIENCE', parents: string[]) {
    const definition = { kind, locale: 'fa', slug: `${run}-${crypto.randomUUID()}`, title: 'روایت آزمون', body: 'متن', journeyIds: parents, links: [] };
    const row = await db.narrative.create({ data: { kind, slug: definition.slug, definition, createdById: actor.id } });
    const revision = await db.narrativeRevision.create({ data: { narrativeId: row.id, version: 1, state: 'Published', definition, authorId: actor.id } });
    return db.narrative.update({ where: { id: row.id }, data: { publishedRevisionId: revision.id, publishedSlug: definition.slug, publishedAt: new Date() } });
  }
  const parent = await narrative('JOURNEY', []); const child = await narrative('EXPERIENCE', [parent.id]);
  const values = input({ related: [{ kind: 'EXPERIENCE', id: child.id }] }); const stay = await publish(values);
  expect((await readPublishedStay(stay.slug, db))?.links).toHaveLength(1);
  await db.narrative.update({ where: { id: parent.id }, data: { publishedRevisionId: null, publishedAt: null, publishedSlug: null } });
  expect((await readPublishedStay(stay.slug, db))?.links).toEqual([]);
  let draft = await service.edit(actor, stay.id, stay.version, values);
  draft = await service.move(actor, draft.id, draft.version, 'Internal Review'); draft = await service.move(actor, draft.id, draft.version, 'Approved');
  await expect(service.move(actor, draft.id, draft.version, 'Published')).rejects.toThrow('UNPUBLISHED_LINK');
});
test('concurrent stale writes leave exactly one revision and audit event', async () => {
  const values = input(); const item = await service.create(actor, values);
  const results = await Promise.allSettled(['اول', 'دوم'].map(title => service.edit(actor, item.id, item.version, { ...values, title })));
  expect(results.filter(value => value.status === 'fulfilled')).toHaveLength(1);
  expect(results.find(value => value.status === 'rejected')).toMatchObject({ reason: { message: 'CONFLICT' } });
  expect(await db.accommodationRevision.count({ where: { accommodationId: item.id } })).toBe(2);
  expect(await db.auditEvent.count({ where: { resourceId: item.id } })).toBe(2);
});
test('authorization, incomplete publication and invalid transitions fail closed', async () => {
  const values = input(); const item = await service.create(actor, { title: 'ناقص', slug: values.slug, type: 'HOTEL' });
  const reader = { ...actor, roles: ['Member'] };
  await expect(service.create(reader, values)).rejects.toThrow('FORBIDDEN');
  await expect(service.get(reader, item.id)).rejects.toThrow('FORBIDDEN');
  await expect(service.list(reader)).rejects.toThrow('FORBIDDEN');
  await expect(service.edit(reader, item.id, 1, values)).rejects.toThrow('FORBIDDEN');
  await expect(service.move(reader, item.id, 1, 'Published')).rejects.toThrow('FORBIDDEN');
  await expect(service.move(actor, item.id, 1, 'Published')).rejects.toThrow('INVALID_TRANSITION');
  let current = await service.move(actor, item.id, 1, 'Internal Review');
  current = await service.move(actor, item.id, current.version, 'Approved');
  await expect(service.move(actor, item.id, current.version, 'Published')).rejects.toThrow('INCOMPLETE_PUBLICATION');
  expect(await db.accommodationRevision.count({ where: { accommodationId: item.id } })).toBe(3);
});
test('same-record revision FK and public slug uniqueness are enforced', async () => {
  const first = await publish(); const second = await publish();
  const revision = await db.accommodationRevision.findFirstOrThrow({ where: { accommodationId: second.id } });
  await expect(db.accommodation.update({ where: { id: first.id }, data: { publishedRevisionId: revision.id } })).rejects.toThrow();
  await expect(service.create(actor, input({ slug: first.slug }))).rejects.toThrow('DUPLICATE_ACCOMMODATION');
  await expect(db.accommodation.update({ where: { id: second.id }, data: { publishedSlug: first.publishedSlug } })).rejects.toThrow();
});
test('public reads omit internal evidence and media reject private, foreign or unlinked identifiers', async () => {
  const asset = await db.mediaAsset.create({ data: { storageKey: `stays/test-${crypto.randomUUID()}.webp`, mimeType: 'image/webp', alt: 'نما', visibility: 'public' } });
  const media = [{ mediaId: asset.id, alt: 'نما', sourceKind: 'TRAVELI', attribution: 'آزمون', rightsEvidence: 'PRIVATE RIGHTS' }];
  const item = await publish(input({ sourceEvidence: 'PRIVATE SOURCE', media }));
  expect(JSON.stringify(await readPublishedStay(item.slug, db))).not.toContain('PRIVATE');
  expect(await publishedStayMedia(item.id, asset.id, db, provider)).toMatchObject({ mimeType: 'image/webp' });
  expect(await publishedStayMedia(item.id, 'catalog-travel-sample', db, provider)).toBeNull();
  await db.mediaAsset.update({ where: { id: asset.id }, data: { visibility: 'private' } });
  expect(await publishedStayMedia(item.id, asset.id, db, provider)).toBeNull();
  await expect(service.create(actor, input({ media }))).rejects.toThrow('INVALID_MEDIA');
  await expect(service.create(actor, input({ media: [{ ...media[0], mediaId: 'catalog-travel-sample' }] }))).rejects.toThrow('INVALID_MEDIA');
  await service.move(actor, item.id, item.version, 'Archived');
  expect(await publishedStayMedia(item.id, asset.id, db, provider)).toBeNull();
});
test('related references require published targets and disappear after withdrawal', async () => {
  const target = await db.content.create({ data: { kind: 'news', slug: `${run}-news`, title: 'خبر', body: 'متن', createdById: actor.id } });
  let item = await service.create(actor, input({ related: [{ kind: 'news', id: target.id }] }));
  item = await service.move(actor, item.id, item.version, 'Internal Review'); item = await service.move(actor, item.id, item.version, 'Approved');
  await expect(service.move(actor, item.id, item.version, 'Published')).rejects.toThrow('UNPUBLISHED_LINK');
  await db.content.update({ where: { id: target.id }, data: { publishedTitle: 'خبر منتشرشده', publishedBody: 'متن', publishedAt: new Date(), publishedRevision: 1 } });
  item = await service.move(actor, item.id, item.version, 'Published');
  expect((await readPublishedStay(item.slug, db))?.links).toEqual([{ title: 'خبر منتشرشده', href: `/fa/news/${target.slug}` }]);
  await db.content.update({ where: { id: target.id }, data: { publishedTitle: null, publishedAt: null } });
  expect((await readPublishedStay(item.slug, db))?.links).toEqual([]);
});
test('all types, deterministic name sorting and bounded pagination use published rows', async () => {
  const destination = `dest-${crypto.randomUUID()}`;
  for (const [index, type] of ['HOTEL', 'BOUTIQUE_HOTEL', 'ECO_LODGE', 'VILLA', 'CAMP'].entries()) await publish(input({ type, destinationSlug: destination, title: `A${index}` }));
  for (const type of ['HOTEL', 'BOUTIQUE_HOTEL', 'ECO_LODGE', 'VILLA', 'CAMP']) expect((await readPublishedStays(parseStayQuery({ destination, type }), db)).total).toBe(1);
  const result = await readPublishedStays(parseStayQuery({ destination, sort: 'name' }), db);
  expect(result.items.map(item => item.title)).toEqual(['A0', 'A1', 'A2', 'A3', 'A4']);
  expect((await readPublishedStays(parseStayQuery({ destination, page: '2' }), db)).items).toEqual([]);
  expect(await readPublishedStays(parseStayQuery({ page: '-1' }), db)).toMatchObject({ items: [], total: 0 });
  expect(await readPublishedStay('invalid/slug', db)).toBeNull();
});
