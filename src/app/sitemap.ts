import type { MetadataRoute } from 'next';
import { publishedContent } from '../modules/content/infrastructure/published';
import { publishedProducts } from '../modules/products/infrastructure/published';
import { storefrontPaths } from '../modules/products/domain/types';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = process.env.APP_URL ?? 'http://localhost:3000';
  const [content, jewels, equipment] = await Promise.all([publishedContent(), publishedProducts('JEWELI'), publishedProducts('TRAVEL_SHOP')]);
  return [...['/fa', '/fa/news', '/fa/tours', '/fa/gallery', '/fa/plans', '/fa/jeweli', '/fa/travel-shop'].map(path => ({ url: origin + path })), ...content.map(item => ({ url: `${origin}/fa/${item.kind}/${item.slug}`, lastModified: item.publishedAt })), ...[...jewels, ...equipment].map(item => ({ url: `${origin}${storefrontPaths[item.storefront]}/${item.slug}`, lastModified: item.publishedAt }))];
}
