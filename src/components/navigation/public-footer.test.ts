import {expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
vi.mock('./public-navigation',()=>({PublicNavigation:()=>null}));
// Route-aware frame needs the current public route when rendered without Next's router.
vi.mock('next/navigation',()=>({usePathname:()=>'/fa'}));
vi.mock('../../modules/content/infrastructure/site-pages',()=>({readSitePage:async()=>({page:null,unavailable:false})}));
import LocaleLayout from '../../app/[locale]/layout';
import PersianLayout from '../../app/fa/layout';
test('landing and fixed Persian routes expose the same canonical brand footer links',async()=>{
  for(const element of [await LocaleLayout({children:null,params:Promise.resolve({locale:'fa'})}),await PersianLayout({children:null})]) {
    const html=renderToStaticMarkup(element);
    expect(html).toContain('aria-label="پیوندهای تراولی"');
    expect(html).toContain('href="/fa/about-eli"');expect(html).toContain('href="/fa/contact"');
  }
});
