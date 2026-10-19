import {expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
vi.mock('../../../../lib/auth/guards',()=>({requireRole:async()=>({id:'admin'})}));
vi.mock('../../../../lib/db',()=>({db:{content:{findMany:async()=>[]}}}));
vi.mock('../../../../modules/content/infrastructure',()=>({mediaRepository:{list:async()=>[]}}));
vi.mock('./actions',()=>({createContent:async()=>{}}));
import AdminContent from './page';
test('generic CMS sends editors to the tour manager before they enter content',async()=>{
 const html=renderToStaticMarkup(await AdminContent());
 expect(html).toContain('href="/fa/admin/tours"');
 expect(html).not.toContain('<option value="tours"');
 expect(html).toContain('<option value="news"');
});
