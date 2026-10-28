import {expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
vi.mock('../../../modules/ratings/editorial-runtime',()=>({editorialRepository:{publicProfiles:async()=>[]}}));
import Guide from './page';
test('guide explains transparency and small samples without fabricated profiles or grants',async()=>{
 const html=renderToStaticMarkup(await Guide());
 for(const text of ['نمونهٔ کم','تعارض منافع','حمایت مالی','href="#customer-rating"','۱ تا ۵','میانگین خام'])expect(html).toContain(text);
 expect(html).toContain('هنوز پروفایل');
});
