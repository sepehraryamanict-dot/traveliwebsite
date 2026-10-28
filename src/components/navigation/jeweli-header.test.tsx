import {expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
vi.mock('next/navigation',()=>({usePathname:()=>'/fa/jeweli'}));
import {StorefrontHeader} from './site-frame';
import {StoreCategoryMenu} from './store-category-menu';
import {catalogTaxonomy} from '../../modules/products/domain/taxonomy';
test('Jeweli header exposes important Traveli pages, shared services and only one parent logo',()=>{
 const html=renderToStaticMarkup(<StorefrontHeader storefront="JEWELI" categories={catalogTaxonomy}/>);
 for(const href of ['/fa','/fa/destinations','/fa/tours','/fa/gallery','/fa/stays','/fa/travel-shop','/fa/souvenirs','/fa/about-eli','/fa/contact','/fa/account','/fa/cart','/fa/search?type=jeweli'])expect(html).toContain(`href="${href}"`);
 expect(html.match(/alt="TRAVELI/g)).toHaveLength(1);expect(html).toContain('aria-expanded="false"');expect(html).not.toContain('href="/fa/compare"');
});
test('Jeweli Persian menu keeps original filter slugs and Collections remains a separate page in both locales',()=>{
 const props={storefront:'JEWELI' as const,base:'/fa/jeweli',categories:catalogTaxonomy,onNavigate:()=>{}};
 const fa=renderToStaticMarkup(<StoreCategoryMenu {...props}/>),en=renderToStaticMarkup(<StoreCategoryMenu {...props} base="/en/jeweli" locale="en"/>);
 for(const [slug,label] of [['necklaces','گردنبندها'],['earrings','گوشواره‌ها'],['bracelets','دستبندها'],['rings','انگشترها'],['other','سایر زیورآلات']]){expect(fa).toContain(`href="/fa/jeweli?category=${slug}"`);expect(fa).toContain(`>${label}<`);}
 expect(fa).toContain('href="/fa/jeweli/collections"');expect(fa).toContain('>کالکشن‌ها<');expect(fa).not.toContain('?category=collections');
 for(const label of ['Necklaces','Earrings','Bracelets','Rings','Other','Collections'])expect(en).toContain(`>${label}<`);
 expect(en).toContain('href="/en/jeweli/collections"');
});
