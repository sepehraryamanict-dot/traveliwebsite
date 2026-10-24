import {renderToStaticMarkup} from 'react-dom/server';
import {expect,test,vi} from 'vitest';
vi.mock('next/navigation',()=>({usePathname:()=>'/fa/travel-shop'}));
vi.mock('../../../lib/db',()=>({db:{$queryRaw:async()=>[{available:false}],productCategory:{findMany:async()=>[
 {id:'travel-hiking',storefront:'TRAVEL_SHOP',slug:'hiking',name:'Updated Hiking',parentId:null,sortOrder:0},
 {id:'travel-tents',storefront:'TRAVEL_SHOP',slug:'tents',name:'Moved tent',parentId:'travel-hiking',sortOrder:0},
]}}}));
import Layout from './layout';
test('server layout supplies persisted names and relationships to the actual header',async()=>{
 const html=renderToStaticMarkup(await Layout({children:<main>Catalog</main>}));
 expect(html).toContain('Updated Hiking');expect(html).toContain('Moved tent');expect(html).toContain('href="/fa/travel-shop?category=tents"');expect(html).toContain('Catalog');
});
