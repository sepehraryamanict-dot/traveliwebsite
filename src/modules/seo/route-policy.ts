export function routePolicy(path: string, origin: string) {
  if (!(path === '/en/coming-soon' || path === '/fa' || path.startsWith('/fa/'))) throw new Error('NOT_FOUND');
  const privateRoute = path === '/en/coming-soon' || /^\/fa\/(admin|account|register|login|preview|search|cart|checkout)(\/|$)/.test(path);
  const schema = path === '/fa' ? 'WebSite' : ['/fa/jeweli','/fa/souvenirs','/fa/travel-shop','/fa/journeys','/fa/experiences'].includes(path) ? 'ItemList' : path.startsWith('/fa/journeys/') ? 'CreativeWork' : path.startsWith('/fa/experiences/') ? 'Article' : path.startsWith('/fa/news/') ? 'NewsArticle' : path.startsWith('/fa/tours/') ? 'TouristTrip' : path.startsWith('/fa/gallery') ? 'ImageGallery' : 'WebPage';
  return { canonical: new URL(path, origin).href, index: !privateRoute, rendering: 'SSR' as const, schema, cache: 'no-store' };
}
