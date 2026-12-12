import { db } from '../../lib/db';
import type {PrismaClient} from '@prisma/client';
import { readPublishedNarrativesUncached } from '../narrative/infrastructure/published';
import { narrativePath } from '../narrative/domain/types';
import { PrismaContentRepository } from '../content/infrastructure/repository';
import { publishedProducts } from '../products/infrastructure/published';
import { storefrontPaths } from '../products/domain/types';
import type { PublicSearchProvider, SearchDocument } from './search';
import { contentPublicPath } from '../content/domain/pages';
import {parseContactPage} from '../content/domain/contact-links';
import {eliSearchText} from '../content/domain/eli-page';
import {readDestinationIndex} from '../destinations/infrastructure/published';
import {PostgresPublicSearchProvider} from './infrastructure/postgres-search';

export class LocalPublicSearchProvider implements PublicSearchProvider {
  constructor(private client:PrismaClient=db){}
  async documents(): Promise<SearchDocument[]> {
    const [content, jeweli, travel, gallery, narratives, souvenirs] = await Promise.all([
      new PrismaContentRepository(this.client).published('fa'), publishedProducts('JEWELI',{invalid:false},this.client), publishedProducts('TRAVEL_SHOP',{invalid:false},this.client),
      // This is the same anonymous-access entitlement as membership.hasEntitlement.
      this.client.galleryItem.findMany({ where: { gallery: { locale: 'fa', entitlementCode: 'gallery.public' } }, select: { id: true, title: true, publicPreview: true } }), readPublishedNarrativesUncached(undefined,this.client), publishedProducts('SOUVENIR_SHOP',{invalid:false},this.client),
    ]);
    const destinations=await readDestinationIndex(this.client);
    return [
      ...destinations.map(d=>({id:d.id,kind:'destinations' as const,title:d.title,text:[d.introduction,d.body,d.geography.country.name,d.geography.region?.name].filter(Boolean).join(' '),href:d.href,publishedAt:d.publishedAt})),
      ...narratives.map(item => ({ id: item.id, kind: item.kind === 'JOURNEY' ? 'journeys' as const : 'experiences' as const, title: item.title, text: item.body, href: narrativePath(item.kind,item.slug)!, publishedAt: item.publishedAt })),
      ...content.flatMap(item => {
        const href = contentPublicPath(item.kind, item.slug);
        return href ? [{ id: item.id, kind: item.kind === 'page' ? 'pages' as const : item.kind, title: item.title, text: item.kind==='page'&&item.slug==='contact'?parseContactPage(item.body).body:item.kind==='page'&&item.slug==='about-eli'?eliSearchText(item.body):item.body, href, publishedAt: item.publishedAt }] : [];
      }),
      ...[...jeweli, ...travel, ...souvenirs].map(item => ({ id: item.id, kind: item.storefront === 'SOUVENIR_SHOP' ? 'souvenirs' as const : item.storefront === 'JEWELI' ? 'jeweli' as const : 'travel-shop' as const, title: item.title, text: [item.body, item.categoryName, item.brand, item.souvenir?.destinationName, item.souvenir?.maker, item.souvenir?.originStory, ...item.specifications.map(field => `${field.key} ${field.value}`)].filter(Boolean).join(' '), href: `${storefrontPaths[item.storefront]}/${encodeURIComponent(item.slug)}`, publishedAt: item.publishedAt })),
      ...gallery.map(item => ({ id: item.id, kind: 'gallery' as const, title: item.title, text: item.publicPreview, href: `/fa/gallery#gallery-${encodeURIComponent(item.id)}` })),
    ];
  }
}
// Legacy corpus provider is retained only for migration parity/reference tests.
export const publicSearchProvider = new PostgresPublicSearchProvider();
