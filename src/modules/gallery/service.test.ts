vi.mock('./catalog-schema',()=>({catalogReady:async()=>false}));
import { beforeEach, expect, test, vi } from 'vitest';
const mocks=vi.hoisted(()=>({read:vi.fn(),entitled:vi.fn()}));
vi.mock('../../lib/db',()=>({db:{galleryItem:{findUnique:mocks.read}}}));
vi.mock('../membership/infrastructure',()=>({hasEntitlement:mocks.entitled}));
import { galleryItemWithoutOffer } from './service';
beforeEach(()=>vi.resetAllMocks());
test('detail without an offer never returns protected fields to a guest',async()=>{
 mocks.read.mockResolvedValue({id:'locked',title:'کوه',publicPreview:'شرح عمومی',protectedBody:'SECRET',media:{storageKey:'PRIVATE'},gallery:{entitlementCode:'gallery.vip'},offer:null});
 mocks.entitled.mockResolvedValue(false);
 expect(await galleryItemWithoutOffer(null,'locked')).toEqual({id:'locked',title:'کوه',publicPreview:'شرح عمومی',locked:true});
});
test('only an entitled viewer receives the controlled preview route',async()=>{
 mocks.read.mockResolvedValue({id:'public-sample',title:'سفر',publicPreview:'عمومی',protectedBody:'روایت',gallery:{entitlementCode:'gallery.public'},offer:null});
 mocks.entitled.mockResolvedValue(true);
 expect(await galleryItemWithoutOffer(null,'public-sample')).toEqual({id:'public-sample',title:'سفر',publicPreview:'عمومی',locked:false,body:'روایت',mediaUrl:'/api/gallery/public-sample/media'});
});
test('an unpublished commercial offer cannot be bypassed through the no-offer detail',async()=>{
 mocks.read.mockResolvedValue({id:'draft',offer:{id:'offer'}});
 expect(await galleryItemWithoutOffer(null,'draft')).toBeNull();
 expect(mocks.entitled).not.toHaveBeenCalled();
 mocks.read.mockResolvedValue(null);
 expect(await galleryItemWithoutOffer(null,'missing')).toBeNull();
});

