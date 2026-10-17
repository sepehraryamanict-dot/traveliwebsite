import type { MetadataRoute } from 'next';
import { readPublishedNarratives } from '../modules/narrative/infrastructure/published';
import { narrativePath, narrativeListPaths } from '../modules/narrative/domain/types';
import { publishedContent } from '../modules/content/infrastructure/published';
import { publishedProducts } from '../modules/products/infrastructure/published';
import { storefrontPaths } from '../modules/products/domain/types';
import { contentPublicPath } from '../modules/content/domain/pages';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = process.env.APP_URL ?? 'http://localhost:3000';
  const [content, jewels, equipment, narratives, souvenirs] = await Promise.all([publishedContent(), publishedProducts('JEWELI'), publishedProducts('TRAVEL_SHOP'),readPublishedNarratives(), publishedProducts('SOUVENIR_SHOP')]);
  return [...new Set(narratives.map(item=>narrativeListPaths[item.kind]))].map(path=>({url:origin+path})).concat([...narratives.map(item=>({url:origin+narrativePath(item.kind,item.slug),lastModified:item.publishedAt})), ...['/fa', '/fa/news', '/fa/tours', '/fa/gallery', '/fa/plans', '/fa/jeweli', '/fa/souvenirs', '/fa/travel-shop'].map(path => ({ url: origin + path })), ...content.flatMap(item => { const path = contentPublicPath(item.kind, item.slug); return path ? [{ url: origin + path, lastModified: item.publishedAt }] : []; }), ...[...jewels, ...equipment, ...souvenirs].map(item => ({ url: `${origin}${storefrontPaths[item.storefront]}/${item.slug}`, lastModified: item.publishedAt }))]);
}
