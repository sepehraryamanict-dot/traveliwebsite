import {expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
vi.mock('next/navigation',()=>({usePathname:()=>'/fa/travel-shop'}));
import {StorefrontHeader} from '../navigation/site-frame';
import {StoreCategoryMenu} from '../navigation/store-category-menu';
import {catalogTaxonomy} from '../../modules/products/domain/taxonomy';
import {TravelShopHighlights} from './travel-shop-highlights';
test('travel header provides main-site routes and shared services without duplicate branding',()=>{
 const html=renderToStaticMarkup(<StorefrontHeader storefront="TRAVEL_SHOP" categories={catalogTaxonomy}/>);
 for(const href of ['/fa','/fa/destinations','/fa/tours','/fa/gallery','/fa/stays','/fa/souvenirs','/fa/jeweli','/fa/contact','/fa/account','/fa/cart','/fa/search?type=travel-shop'])expect(html).toContain(`href="${href}"`);
 expect(html.match(/alt="TRAVELI/g)).toHaveLength(1);expect(html).toContain('aria-expanded="false"');
});
test('real category links render Persian labels while English titles stay available for English UI',()=>{
 const props={storefront:'TRAVEL_SHOP' as const,base:'/fa/travel-shop',categories:catalogTaxonomy,onNavigate:()=>{}};
 const fa=renderToStaticMarkup(<StoreCategoryMenu {...props}/>),en=renderToStaticMarkup(<StoreCategoryMenu {...props} base="/en/travel-shop" locale="en"/>);
 expect(fa).toContain('زیرگروه‌های کوهنوردی و پیمایش');expect(fa).not.toContain('>Water Sports<');expect(fa).toContain('href="/fa/travel-shop?category=water-sports"');
 expect(en).toContain('>Water Sports<');expect(en).toContain('>Tents<');expect(en).toContain('href="/en/travel-shop?category=tents"');
});
test('three independent promo sections disclose one sample advertisement each and link to real paths',()=>{
 const html=renderToStaticMarkup(<TravelShopHighlights/>);
 for(const id of ['bestsellers','offers','travel-festival'])expect(html).toContain(`id="${id}"`);
 for(const title of ['پرفروش‌ها','تخفیف‌دارها','جشنوارهٔ سفر'])expect(html).toContain(title);
 expect(html.match(/>آگهی نمایشی</g)).toHaveLength(3);expect(html).not.toContain('افزودن به سبد');expect(html).not.toContain('٪');
 expect(html).toContain('href="/fa/travel-shop?category=camping#store-catalog"');expect(html).toContain('href="/fa/compare"');
});
