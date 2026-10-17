import { storefrontPaths, type Storefront } from '../../modules/products/domain/types';

export const storefrontBrands = {
  JEWELI: { name: 'جوولی', wordmark: 'JEWELI', theme: 'jeweli', subtitle: 'جزئیات کوچک، روایت‌های ماندگار', searchKind: 'jeweli', categories: [['حلقه‌ها', 'rings'], ['گردنبندها', 'necklaces']] },
  TRAVEL_SHOP: { name: 'تجهیزات سفر', wordmark: 'TRAVEL SHOP', theme: 'travel', subtitle: 'انتخابی برای مسیر پیش رو', searchKind: 'travel-shop', categories: [['کمپینگ', 'camping'], ['کوله‌گردی', 'backpacking']] },
  SOUVENIR_SHOP: { name: 'سوغات', wordmark: 'SOUVENIRS', theme: 'souvenirs', subtitle: 'روایت ماندگار مقصد', searchKind: 'souvenirs', categories: [['صنایع دستی', 'handcraft'], ['خوراکی‌های محلی', 'food'], ['هدیه و یادگاری', 'gifts']] },
} as const;

export function storefrontAt(pathname: string): Storefront | undefined {
  return (Object.keys(storefrontPaths) as Storefront[]).find(key => pathname === storefrontPaths[key] || pathname.startsWith(`${storefrontPaths[key]}/`));
}
