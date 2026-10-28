import { expect, test } from 'vitest';
import { pageSlugs, contentPublicPath } from './pages';
import { contentInput } from '../application/service';
const base = { title: 'عنوان', body: 'متن', locale: 'fa' };
test('managed pages accept exactly the two reserved identities', () => {
  for (const slug of pageSlugs) expect(contentInput.parse({ ...base, kind: 'page', slug })).toMatchObject({ kind: 'page', slug });
  for (const slug of ['about', 'contact-us', '../admin', '', 'news']) expect(contentInput.safeParse({ ...base, kind: 'page', slug }).success).toBe(false);
});
test('news and tours retain existing identifiers and locale validation', () => {
  for (const kind of ['news', 'tours']) expect(contentInput.parse({ ...base, kind, slug: 'sample-story',...(kind==='tours'?{tourDraft:{schemaVersion:1,experienceIds:[],schedules:[]}}:{}) })).toMatchObject({ kind, slug: 'sample-story' });
  expect(contentInput.safeParse({ ...base, locale: 'en', kind: 'page', slug: 'contact' }).success).toBe(false);
});
test('public mapping produces fixed brand routes and existing editorial routes only', () => {
  expect(contentPublicPath('page', 'about-eli')).toBe('/fa/about-eli');
  expect(contentPublicPath('page', 'contact')).toBe('/fa/contact');
  expect(contentPublicPath('news', 'story')).toBe('/fa/news/story');
  expect(contentPublicPath('tours', 'trip')).toBe('/fa/tours/trip');
  for (const [kind, slug] of [['page', 'other'], ['news', '../admin'], ['unknown', 'story'], ['news', '']]) expect(contentPublicPath(kind, slug)).toBeNull();
});
