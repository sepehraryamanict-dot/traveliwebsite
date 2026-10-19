import type { PublicProduct } from './types';
import { parseCatalogQuery } from './validation';
export type SouvenirQuery = { category?: string; destination?: string; invalid: boolean };
export function parseSouvenirQuery(input: Record<string, string | string[] | undefined>): SouvenirQuery {
  const category = parseCatalogQuery({ category: input.category === '' ? undefined : input.category });
  const destination = parseCatalogQuery({ category: input.destination === '' ? undefined : input.destination });
  return { ...(category.category ? { category: category.category } : {}), ...(destination.category ? { destination: destination.category } : {}), invalid: category.invalid || destination.invalid };
}
export function filterSouvenirs(products: PublicProduct[], query: SouvenirQuery) {
  return query.invalid ? [] : products.filter(product => product.storefront === 'SOUVENIR_SHOP' && !!product.souvenir && (!query.category || product.categorySlug === query.category) && (!query.destination || product.souvenir.destinationSlug === query.destination));
}
export const souvenirKindLabels = { HANDCRAFT: 'صنایع دستی', REGIONAL_GIFT: 'هدیه محلی', FOOD: 'خوراکی محلی', LOCAL_ART: 'هنر محلی', CULTURAL: 'فرهنگی', LIMITED_COLLECTION: 'مجموعه محدود', MEMORABILIA: 'یادگاری' };
