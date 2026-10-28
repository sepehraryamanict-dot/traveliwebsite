import {expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
vi.mock('../../lib/db',()=>({db:{}}));
vi.mock('../../modules/partners/infrastructure/published',()=>({PublishedPartners:class{
 async readPartnerPublic(){return {slug:'partner-fixture',businessName:'همکار',description:'معرفی',country:'ایران',province:'تهران',city:'تهران',links:[],channels:['TRAVEL_SHOP','JEWELI']};}
 async readPartnerListings(_slug:string,channel:string,query:{page?:number}={}){const page=query.page??1;return {items:[{listingId:channel+page,title:page===2?'عرضهٔ بیست‌وپنجم':'عرضهٔ نخست',href:'/fa/travel-shop/fixture'}],total:25,page,limit:24};}
}}));
import Page from '../../app/fa/partners/[slug]/page';
it('public channel navigation reaches page2 and keeps the other channel page',async()=>{
 const html=renderToStaticMarkup(await Page({params:Promise.resolve({slug:'partner-fixture'}),searchParams:Promise.resolve({TRAVEL_SHOPPage:'2',JEWELIPage:'1'})}));
 expect(html).toContain('عرضهٔ بیست‌وپنجم');
 expect(html).toContain('TRAVEL_SHOPPage=2&amp;JEWELIPage=2');
 expect(html).toContain('TRAVEL_SHOPPage=1&amp;JEWELIPage=1');
});
