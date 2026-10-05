import type { MetadataRoute } from 'next';
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${process.env.APP_URL ?? 'http://localhost:3000'}/fa`, changeFrequency: 'daily', priority: 1 }];
}
