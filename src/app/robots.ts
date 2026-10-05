import type { MetadataRoute } from 'next';
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/fa', disallow: ['/en/', '/fa/admin/', '/fa/account/', '/fa/preview/', '/api/'] }, sitemap: `${process.env.APP_URL ?? 'http://localhost:3000'}/sitemap.xml` };
}
