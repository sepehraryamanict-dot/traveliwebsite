import type { MetadataRoute } from 'next';
import { readPublishedNarratives } from '../modules/narrative/infrastructure/published';
import { narrativePath, narrativeListPaths } from '../modules/narrative/domain/types';
import { publishedContent } from '../modules/content/infrastructure/published';
import { publishedProducts } from '../modules/products/infrastructure/published';
import { storefrontPaths } from '../modules/products/domain/types';
import { contentPublicPath } from '../modules/content/domain/pages';
import { publishedStaySitemapEntries } from '../modules/accommodations/infrastructure/published';
import {publishedCollections} from '../modules/collections/infrastructure/published';
import {readDestinationIndex} from '../modules/destinations/infrastructure/published';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = process.env.APP_URL ?? 'http://localhost:3000';
  const stays = await publishedStaySitemapEntries();
  const destinations=await readDestinationIndex();
  const collections=await publishedCollections();
  const [content, jewels, equipment, narratives, souvenirs] = await Promise.all([publishedContent(), publishedProducts('JEWELI'), publishedProducts('TRAVEL_SHOP'),readPublishedNarratives(), publishedProducts('SOUVENIR_SHOP')]);
  return [...new Set(narratives.map(item=>narrativeListPaths[item.kind]))].map(path=>({url:origin+path})).concat([...destinations.map(d=>({url:origin+d.href,lastModified:d.publishedAt})),{url:origin+'/fa/destinations'},...collections.map(item=>({url:`${origin}/fa/jeweli/collections/${item.slug}`,lastModified:item.publishedAt})),...narratives.map(item=>({url:origin+narrativePath(item.kind,item.slug),lastModified:item.publishedAt})), ...['/fa', '/fa/news', '/fa/tours', '/fa/gallery', '/fa/plans', '/fa/jeweli', '/fa/jeweli/collections', '/fa/souvenirs', '/fa/travel-shop', '/fa/stays', '/fa/choosing-guide'].map(path => ({ url: origin + path })), ...stays.map(item => ({ url: `${origin}/fa/stays/${item.publishedSlug}`, lastModified: item.publishedAt ?? undefined })), ...content.flatMap(item => { const path = contentPublicPath(item.kind, item.slug); return path ? [{ url: origin + path, lastModified: item.publishedAt }] : []; }), ...[...jewels, ...equipment, ...souvenirs].map(item => ({ url: `${origin}${storefrontPaths[item.storefront]}/${item.slug}`, lastModified: item.publishedAt }))]);
}
