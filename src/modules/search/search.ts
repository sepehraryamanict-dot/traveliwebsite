export const searchKinds = ['all', 'news', 'tours', 'pages', 'journeys', 'experiences', 'jeweli', 'travel-shop', 'souvenirs', 'gallery','destinations'] as const;
export type SearchKind = Exclude<typeof searchKinds[number], 'all'>;
export type SearchDocument = { id: string; kind: SearchKind; title: string; text: string; href: string; publishedAt?: Date };
export interface PublicSearchProvider { documents(): Promise<SearchDocument[]> }
export type SearchQuery = { q: string; type: typeof searchKinds[number]; sort: 'relevance' | 'newest'; page: number; status: 'empty' | 'valid' | 'invalid' };
export type SearchResult = { items: (SearchDocument & { excerpt: string })[]; total: number; pageCount: number };
export interface BoundedPublicSearchProvider {search(query:SearchQuery):Promise<SearchResult>}
export const searchRawQueryLimit = 400;
export function normalizeSearch(value: string): string {
  return value.normalize('NFKC').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[\u200c-\u200f\u202a-\u202e]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
}
export function parseSearchQuery(params: Record<string, string | string[] | undefined>): SearchQuery {
  const query: SearchQuery = { q: typeof params.q === 'string' ? params.q.trim() : '', type: 'all', sort: 'relevance', page: 1, status: 'empty' };
  if (['q', 'type', 'sort', 'page'].some(key => params[key] !== undefined && typeof params[key] !== 'string')) return { ...query, status: 'invalid' };
  if (params.type !== undefined && !searchKinds.includes(params.type as SearchQuery['type'])) return { ...query, status: 'invalid' };
  if (params.sort !== undefined && params.sort !== 'relevance' && params.sort !== 'newest') return { ...query, status: 'invalid' };
  if (params.page !== undefined && (!/^[1-9]\d{0,4}$/.test(params.page as string) || Number(params.page) > 10000)) return { ...query, status: 'invalid' };
  query.type = (params.type || 'all') as SearchQuery['type']; query.sort = (params.sort || 'relevance') as SearchQuery['sort']; query.page = Number(params.page || 1);
  if (!query.q) return query;
  if ([...query.q].length > searchRawQueryLimit) return { ...query, status: 'invalid' };
  const length = [...normalizeSearch(query.q)].length;
  query.status = length >= 2 && length <= 100 ? 'valid' : 'invalid';
  return query;
}
export async function searchPublic(provider: PublicSearchProvider|BoundedPublicSearchProvider, query: SearchQuery): Promise<SearchResult> {
  if (query.status !== 'valid') return { items: [], total: 0, pageCount: 0 };
  if('search' in provider)return provider.search(query);
  const terms = normalizeSearch(query.q).split(' ');
  const ranked = (await provider.documents()).filter(doc => query.type === 'all' || doc.kind === query.type).map(doc => {
    const title = normalizeSearch(doc.title), text = normalizeSearch(doc.text);
    return { doc, matches: terms.every(term => `${title} ${text}`.includes(term)), score: terms.reduce((sum, term) => sum + (title.includes(term) ? 3 : text.includes(term) ? 1 : 0), 0) };
  }).filter(item => item.matches);
  ranked.sort((a, b) => (query.sort === 'newest' ? (b.doc.publishedAt?.getTime() ?? 0) - (a.doc.publishedAt?.getTime() ?? 0) : b.score - a.score) || a.doc.kind.localeCompare(b.doc.kind, 'en') || a.doc.id.localeCompare(b.doc.id, 'en'));
  return { total: ranked.length, pageCount: Math.ceil(ranked.length / 12), items: ranked.slice((query.page - 1) * 12, query.page * 12).map(({ doc }) => ({ ...doc, excerpt: [...doc.text.replace(/\s+/g, ' ').trim()].slice(0, 160).join('') })) };
}
export function searchHref(query: SearchQuery, page: number): string {
  if (!Number.isInteger(page) || page < 1 || page > 10000) throw new Error('INVALID_PAGE');
  return `/fa/search?${new URLSearchParams({ q: query.q, type: query.type, sort: query.sort, page: String(page) })}`;
}
