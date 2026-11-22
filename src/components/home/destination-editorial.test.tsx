import {expect,test,vi} from 'vitest';
vi.mock('next/navigation', async importOriginal => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn() }),
}));
import {renderToStaticMarkup} from 'react-dom/server';
import {TraveliHome} from './traveli-home';
import type {ContentDocument} from '../../modules/content/application/service';
test('home keeps exactly three editorial cards, one destination entry and six independent sections',()=>{
 for(const count of [0,1,2]){const content=Array.from({length:count},(_,i)=>({id:'qa-'+i,kind:'news',locale:'fa',slug:'qa-'+i,title:'QA '+i,body:'QA',state:'Published',version:1,publishedAt:new Date()})) as ContentDocument[];
 const html=renderToStaticMarkup(<TraveliHome content={content}/>);const editorial=html.slice(html.indexOf('id="discover-traveli"'),html.indexOf('aria-label="میانبرهای تراولی"'));
 expect((editorial.match(/class="home-story"/g)??[])).toHaveLength(3);
 expect((editorial.match(/href="\/fa\/destinations"/g)??[])).toHaveLength(2);
 for(const slug of ['gear','souvenirs','gallery','stays','jeweli'])expect(html).toContain('id="home-store-'+slug+'"');
 expect(html).toContain('تور و رویداد');
 }
});
