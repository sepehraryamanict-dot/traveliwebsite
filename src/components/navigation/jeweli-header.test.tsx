import {expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
const route=vi.hoisted(()=>({pathname:'/fa/jeweli'}));
vi.mock('next/navigation',()=>({usePathname:()=>route.pathname}));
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

test.each(['/fa/jeweli','/fa/jeweli/collections','/fa/jeweli/sample-ring'])('World and Magazine replace standalone links with disclosures at %s',(pathname)=>{
 route.pathname=pathname;
 const html=renderToStaticMarkup(<StorefrontHeader storefront="JEWELI" categories={catalogTaxonomy}/>);
 expect(html).toContain('جهان تراولی');expect(html).toContain('مجله تراولی');
 for(const group of ['traveli','discover'])expect(html).toContain(`aria-controls="jeweli-nav-${group}"`);
 for(const href of ['/fa/about','/fa/about-eli','/fa/contact','/fa/social-responsibility','/fa/journeys','/fa/experiences','/fa/news'])expect(html).toContain(`href="${href}"`);
 expect(html).not.toContain('>تراولی</a>');expect(html).not.toContain('>دربارهٔ الی</a>');
});
