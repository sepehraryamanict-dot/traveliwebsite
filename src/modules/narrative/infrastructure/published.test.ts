import {beforeEach,expect,test,vi} from 'vitest';
const mocks=vi.hoisted(()=>({nodes:vi.fn(),products:vi.fn(),gallery:vi.fn(),content:vi.fn()}));
vi.mock('../../../lib/db',()=>({db:{narrative:{findMany:mocks.nodes},product:{findMany:mocks.products},galleryItem:{findMany:mocks.gallery},content:{findMany:mocks.content}}}));
import {readPublishedNarratives,readNarrativeLinks} from './published';
const definition=(kind:string,slug:string,journeyIds:string[]=[])=>({kind,locale:'fa',slug,title:`PUBLIC_${slug}`,body:'PUBLIC_BODY',journeyIds,links:[]});
function node(id:string,kind:string,journeyIds:string[]=[]){return {id,kind,publishedSlug:id,publishedAt:new Date(),publishedRevisionId:`rev-${id}`,publishedRevision:{state:'Published',definition:definition(kind,id,journeyIds)}};}
beforeEach(()=>{vi.resetAllMocks();mocks.products.mockResolvedValue([]);mocks.gallery.mockResolvedValue([]);mocks.content.mockResolvedValue([]);});
test('public narrative reads only approved definitions and suppresses orphan/private draft data',async()=>{
 mocks.nodes.mockResolvedValue([node('parent','JOURNEY'),{...node('child','EXPERIENCE',['parent']),definition:{body:'PRIVATE_DRAFT'}},node('orphan','EXPERIENCE',['missing']),{...node('bad','JOURNEY'),publishedRevision:null}]);
 const nodes=await readPublishedNarratives();expect(nodes.map(n=>n.id)).toEqual(['parent','child']);expect(JSON.stringify(nodes)).not.toContain('PRIVATE');
 const projection=mocks.nodes.mock.calls[0][0].select;expect(projection).not.toHaveProperty('definition');expect(projection.publishedRevision.select).toEqual({definition:true,state:true});
});
test('last parent withdrawal hides child while another live approved parent keeps it public',async()=>{
 mocks.nodes.mockResolvedValue([node('other','JOURNEY'),node('child','EXPERIENCE',['first','other'])]);expect((await readPublishedNarratives()).map(n=>n.id)).toContain('child');
 mocks.nodes.mockResolvedValue([node('child','EXPERIENCE',['first','other'])]);expect(await readPublishedNarratives()).toEqual([]);
});
test('invalid published snapshots cannot invent a route or bypass parent shape validation',async()=>{
 mocks.nodes.mockResolvedValue([{...node('bad','JOURNEY'),publishedRevision:{state:'Published',definition:definition('JOURNEY','../private')}},{...node('child','EXPERIENCE'),publishedRevision:{state:'Draft',definition:definition('EXPERIENCE','child',['parent'])}}]);expect(await readPublishedNarratives()).toEqual([]);
});
test('related gallery queries are anonymous-public and never select protected data',async()=>{
 mocks.gallery.mockResolvedValue([{id:'public',title:'عنوان تصویر'}]);
 const links=await readNarrativeLinks([{kind:'gallery',id:'public'}]);expect(links).toEqual([{kind:'gallery',id:'public',title:'عنوان تصویر',href:'/fa/gallery#gallery-public'}]);
 const query=mocks.gallery.mock.calls[0][0];expect(query.where.gallery.entitlementCode).toBe('gallery.public');expect(JSON.stringify(query)).not.toContain('protectedBody');expect(query.select).toEqual({id:true,title:true});
});
