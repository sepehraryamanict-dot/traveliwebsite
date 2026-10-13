import { db } from '../../lib/db';
import { PrismaContentRepository } from '../content/infrastructure/repository';
import { publishedProducts } from '../products/infrastructure/published';
import { storefrontPaths } from '../products/domain/types';
import type { PublicSearchProvider, SearchDocument } from './search';

export class LocalPublicSearchProvider implements PublicSearchProvider {
  async documents(): Promise<SearchDocument[]> {
    const [content, jeweli, travel, gallery] = await Promise.all([
      new PrismaContentRepository(db).published('fa'), publishedProducts('JEWELI'), publishedProducts('TRAVEL_SHOP'),
      // This is the same anonymous-access entitlement as membership.hasEntitlement.
      db.galleryItem.findMany({ where: { gallery: { locale: 'fa', entitlementCode: 'gallery.public' } }, select: { id: true, title: true, publicPreview: true } }),
    ]);
    return [
      ...content.filter(item => item.kind === 'news' || item.kind === 'tours').map(item => ({ id: item.id, kind: item.kind, title: item.title, text: item.body, href: `/fa/${item.kind}/${encodeURIComponent(item.slug)}`, publishedAt: item.publishedAt })),
      ...[...jeweli, ...travel].map(item => ({ id: item.id, kind: item.storefront === 'JEWELI' ? 'jeweli' as const : 'travel-shop' as const, title: item.title, text: [item.body, item.categoryName, item.brand, ...item.specifications.map(field => `${field.key} ${field.value}`)].filter(Boolean).join(' '), href: `${storefrontPaths[item.storefront]}/${encodeURIComponent(item.slug)}`, publishedAt: item.publishedAt })),
      ...gallery.map(item => ({ id: item.id, kind: 'gallery' as const, title: item.title, text: item.publicPreview, href: `/fa/gallery#gallery-${encodeURIComponent(item.id)}` })),
    ];
  }
}
export const publicSearchProvider = new LocalPublicSearchProvider();
