import {expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
vi.mock('../../app/fa/partners/actions',()=>({partnerCommand:async()=>({status:'idle'})}));
import {SupplyCard} from './supply-panel';
it('shows the exact candidate material and only offers a replacement revision of the same target',()=>{
 const html=renderToStaticMarkup(<SupplyCard isEli supply={{id:'l1',targetId:'p1',candidate:{title:'عنوان نسخهٔ مصوب',priceMinor:'123456',currency:'IRR'},version:1,state:'DRAFT',currentRevisionId:'lr1',publishedRevisionId:'old',kind:'PRODUCT',partnerId:'partner',productRevisionId:'r1',contentRevisionId:null,accommodationRevisionId:null}} targets={[{kind:'PRODUCT',id:'p1',revisionId:'r2',title:'نسخهٔ همین هدف'},{kind:'PRODUCT',id:'p2',revisionId:'other',title:'نسخهٔ هدف دیگر'}]}/>);
 expect(html).toContain('123456');expect(html).toContain('عنوان نسخهٔ مصوب');expect(html).toContain('نسخهٔ همین هدف');expect(html).not.toContain('نسخهٔ هدف دیگر');expect(html).toContain('ابطال تأیید عرضه');
});
