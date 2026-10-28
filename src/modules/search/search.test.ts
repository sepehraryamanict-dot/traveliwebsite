import { expect, test, vi } from 'vitest';
import { normalizeSearch, parseSearchQuery, searchPublic, searchHref, type SearchDocument } from './search';
const documents: SearchDocument[] = Array.from({ length: 15 }, (_, i) => ({ id: String(i), kind: i % 2 ? 'news' : 'jeweli', title: `سفر ${i}`, text: 'تجهیزات کمپ و حلقه', href: `/fa/news/story-${i}`, publishedAt: new Date(2026, 0, i + 1) }));
test('Souvenir results have their own searchable kind', async () => {
  const provider = { documents: async () => [...documents, { id: 'souvenir', kind: 'souvenirs' as const, title: 'سوغات سفر', text: 'کرمان', href: '/fa/souvenirs/test' }] };
  const result = await searchPublic(provider, parseSearchQuery({ q: 'سفر', type: 'souvenirs' }));
  expect(result.items.map(item => item.id)).toEqual(['souvenir']);
});
test('Persian Arabic letters, diacritics, half spaces and casing normalize together', () => {
  expect(normalizeSearch('  كِيف‌سفر يَزد  RING ')).toBe('کیف سفر یزد ring');
});
test('empty, duplicate and malformed queries never call the provider', async () => {
  const provider = { documents: vi.fn() };
  for (const params of [{}, { q: ' ' }, { q: ['سفر', 'کمپ'] }, { q: 'س' }, { q: 'a'.repeat(101) }, { q: 'سفر', page: '0' }, { q: 'سفر', type: 'admin' }, { q: 'سفر', sort: ['newest'] }]) {
    await searchPublic(provider, parseSearchQuery(params));
  }
  expect(provider.documents).not.toHaveBeenCalled();
});
test('matching is all terms, literal and limited to the selected public kind', async () => {
  const provider = { documents: async () => documents };
  expect((await searchPublic(provider, parseSearchQuery({ q: 'سفر حلقه', type: 'news' }))).total).toBe(7);
  expect((await searchPublic(provider, parseSearchQuery({ q: 'سفر ناموجود' }))).total).toBe(0);
  expect((await searchPublic(provider, parseSearchQuery({ q: '.*' }))).total).toBe(0);
});
test('relevance prefers titles, newest uses dates, ties are stable by kind/id', async () => {
  const provider = { documents: async () => [
    { ...documents[0], id: 'b', title: 'کمپ', text: 'سفر', publishedAt: new Date(2026, 0, 4) },
    { ...documents[0], id: 'a', title: 'سفر', text: 'کمپ', publishedAt: new Date(2026, 0, 1) },
  ] };
  expect((await searchPublic(provider, parseSearchQuery({ q: 'سفر' }))).items[0].id).toBe('a');
  expect((await searchPublic(provider, parseSearchQuery({ q: 'سفر', sort: 'newest' }))).items[0].id).toBe('b');
  const tied = { documents: async () => ['b', 'a'].map(id => ({ ...documents[0], id })) };
  expect((await searchPublic(tied, parseSearchQuery({ q: 'سفر' }))).items.map(item => item.id)).toEqual(['a', 'b']);
});
test('pagination is bounded and keeps a truthful total on out of range pages', async () => {
  const provider = { documents: async () => documents };
  const query = parseSearchQuery({ q: 'سفر', page: '2' });
  const result = await searchPublic(provider, query);
  expect(result).toMatchObject({ total: 15, pageCount: 2 }); expect(result.items).toHaveLength(3);
  expect((await searchPublic(provider, parseSearchQuery({ q: 'سفر', page: '3' }))).items).toHaveLength(0);
  expect(parseSearchQuery({ q: 'سفر', page: '10001' }).status).toBe('invalid');
});
test('page links safely retain query type sort and reject unsafe page numbers', () => {
  const query = parseSearchQuery({ q: 'سفر & کمپ', type: 'jeweli', sort: 'newest' });
  const url = new URL(searchHref(query, 2), 'https://example.test');
  expect(url.searchParams.get('q')).toBe('سفر & کمپ');
  expect(url.searchParams.get('type')).toBe('jeweli'); expect(url.searchParams.get('sort')).toBe('newest');
  expect(url.searchParams.get('page')).toBe('2');
  expect(() => searchHref(query, -1)).toThrow('INVALID_PAGE');
});
test('provider failures propagate to page error handling, never fake an empty result', async () => {
  await expect(searchPublic({ documents: async () => { throw new Error('DB_DOWN'); } }, parseSearchQuery({ q: 'سفر' }))).rejects.toThrow('DB_DOWN');
});
test('native bounded backend is used only for valid queries without requesting a corpus',async()=>{
 let calls=0;const backend={search:async()=>{calls++;return {items:[],total:25,pageCount:3};}};
 expect(await searchPublic(backend,parseSearchQuery({q:'سفر'}))).toEqual({items:[],total:25,pageCount:3});
 await searchPublic(backend,parseSearchQuery({q:['bad','duplicate']}));expect(calls).toBe(1);
});
test('effective Persian query length is measured after diacritics and letter normalization', async () => {
  const provider = { documents: vi.fn().mockResolvedValue([]) };
  await searchPublic(provider, parseSearchQuery({ q: 'سَ' }));
  expect(provider.documents).not.toHaveBeenCalled();
  expect(parseSearchQuery({ q: 'سَ'.repeat(51) }).status).toBe('valid');
  expect(parseSearchQuery({ q: 'سَ'.repeat(100) }).status).toBe('valid');
  expect(parseSearchQuery({ q: 'سَ'.repeat(101) }).status).toBe('invalid');
});
test('explicit empty control values are invalid and never start a public scan', async () => {
  const provider = { documents: vi.fn().mockResolvedValue([]) };
  for (const key of ['page', 'type', 'sort']) {
    const query = parseSearchQuery({ q: 'سفر', [key]: '' });
    expect(query.status).toBe('invalid');
    await searchPublic(provider, query);
  }
  expect(provider.documents).not.toHaveBeenCalled();
});
test('managed published pages have an explicit searchable type', () => {
  const query = parseSearchQuery({ q: 'تراولی', type: 'pages' });
  expect(query.status).toBe('valid');
  expect(new URL(searchHref(query, 2), 'https://example.test').searchParams.get('type')).toBe('pages');
});
