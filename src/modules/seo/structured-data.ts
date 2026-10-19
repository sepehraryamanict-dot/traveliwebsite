export function structuredData(content: { kind: string; slug: string; title: string; body: string; publishedAt?: Date }, origin: string) {
  const news = content.kind === 'news';
  return JSON.stringify({ '@context': 'https://schema.org', '@type': news ? 'NewsArticle' : 'TouristTrip', url: new URL(`/fa/${content.kind}/${content.slug}`, origin).href, inLanguage: 'fa', ...(news ? { headline: content.title, articleBody: content.body, publisher: { '@type': 'Organization', name: 'TRAVELI' }, datePublished: content.publishedAt?.toISOString() } : { name: content.title, description: content.body }) }).replace(/</g, '\\u003c');
}
