import type { MetadataRoute } from 'next';
import { publishedContent } from '../modules/content/infrastructure/published';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = process.env.APP_URL ?? 'http://localhost:3000';
  return [...['/fa', '/fa/news', '/fa/tours', '/fa/gallery', '/fa/plans'].map(path => ({ url: origin + path })), ...(await publishedContent()).map(item => ({ url: `${origin}/fa/${item.kind}/${item.slug}`, lastModified: item.publishedAt }))];
}
