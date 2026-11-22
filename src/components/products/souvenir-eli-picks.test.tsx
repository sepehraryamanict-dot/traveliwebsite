import {afterEach,beforeEach,expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
const mocks=vi.hoisted(()=>({findMany:vi.fn(),publicProducts:vi.fn(),visible:vi.fn()}));
vi.mock('../../lib/db',()=>({db:{productEditorial:{findMany:mocks.findMany}}}));
vi.mock('../../modules/ratings/editorial-runtime',()=>({editorialRepository:{publicProducts:mocks.publicProducts}}));
vi.mock('../../modules/partners/infrastructure/visibility',()=>({visibleSupplyIds:mocks.visible}));
import {readSouvenirEliPicks,SouvenirEliPicks} from './souvenir-eli-picks';
const row=(id:string)=>({id:`claim-${id}`,productId:id,product:{id,publishedAt:new Date(),publishedSlug:id,publishedRevision:{definition:{slug:id,title:id,storefront:'SOUVENIR_SHOP',souvenir:{kind:'HANDCRAFT'}}}}});
const view=(type?:string)=>({status:'ready',claims:type?[{type}]:[]});
beforeEach(()=>{vi.clearAllMocks();vi.stubEnv('ELI_APPROVER_USER_ID','eli');mocks.visible.mockImplementation(async(_db,_kind,ids)=>new Set(ids));});
afterEach(()=>vi.unstubAllEnvs());
test('does not grant editorial selections without a configured Eli account',async()=>{
 vi.stubEnv('ELI_APPROVER_USER_ID','');expect(await readSouvenirEliPicks()).toEqual([]);expect(mocks.findMany).not.toHaveBeenCalled();
});
test('only exposes publicly visible products with a valid choice or premium grant',async()=>{
 mocks.findMany.mockResolvedValue([row('choice'),row('reviewed'),row('expired'),row('hidden'),row('premium')]);
 mocks.visible.mockResolvedValue(new Set(['choice','reviewed','expired','premium']));
 mocks.publicProducts.mockResolvedValue(new Map([['choice',view('ELI_CHOICE')],['reviewed',view('ELI_REVIEWED')],['expired',view()],['premium',view('ELI_PREMIUM')]]));
 expect((await readSouvenirEliPicks()).map(p=>p.id)).toEqual(['choice','premium']);
});
test('continues beyond a batch of withdrawn or expired selections',async()=>{
 mocks.findMany.mockResolvedValueOnce(Array.from({length:24},(_,i)=>row(`expired-${i}`))).mockResolvedValueOnce([row('valid')]);
 mocks.publicProducts.mockResolvedValueOnce(new Map()).mockResolvedValueOnce(new Map([['valid',view('ELI_CHOICE')]]));
 expect((await readSouvenirEliPicks()).map(p=>p.id)).toEqual(['valid']);
});
test('shows an honest unavailable state when editorial data cannot be read',async()=>{
 mocks.findMany.mockRejectedValue(new Error('offline'));
 const html=renderToStaticMarkup(await SouvenirEliPicks());expect(html).toContain('موقتاً در دسترس نیستند');expect(html).not.toContain('دیدن محصول و ارزیابی الی');
});
