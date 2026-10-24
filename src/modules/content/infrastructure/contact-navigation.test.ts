import {beforeEach,expect,test,vi} from 'vitest';
const mocks=vi.hoisted(()=>({get:vi.fn(),mutate:vi.fn(),revalidate:vi.fn()}));
vi.mock('../../../lib/db',()=>({db:{}}));
vi.mock('next/cache',()=>({revalidatePath:mocks.revalidate}));
vi.mock('./repository',()=>({PrismaContentRepository:class{get=mocks.get;mutate=mocks.mutate;}}));
import {contentService} from './index';
const row={id:'contact',kind:'page',locale:'fa',slug:'contact',title:'ارتباط',body:'Telegram: https://t.me/updated',state:'Approved',version:3};
beforeEach(()=>{vi.clearAllMocks();mocks.get.mockResolvedValue(row);mocks.mutate.mockResolvedValue({...row,state:'Published',version:4});});
test.each(['Published','Archived'] as const)('contact %s invalidates the shared layout, not just the contact page',async next=>{
 if(next==='Archived')mocks.get.mockResolvedValue({...row,state:'Published',publishedAt:new Date()});
 await contentService.move({id:'admin',roles:['Admin']},'contact',3,next);
 expect(mocks.revalidate).toHaveBeenCalledWith('/fa','layout');
 expect(mocks.revalidate).toHaveBeenCalledWith('/[locale]','layout');
});
test('editing a draft does not change or invalidate public navigation',async()=>{
 await contentService.edit({id:'admin',roles:['Admin']},'contact',3,{title:'ارتباط',body:'Telegram: https://t.me/private_draft'});
 expect(mocks.revalidate).not.toHaveBeenCalled();
});
