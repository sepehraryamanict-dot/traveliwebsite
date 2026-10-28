import {expect,test,vi} from 'vitest';
vi.mock('../../destinations/infrastructure/published',()=>({readDestinationIndex:async()=>[]}));
vi.mock('../../collections/infrastructure/published',()=>({publishedCollections:async()=>[]}));
vi.mock('../../accommodations/infrastructure/published',()=>({publishedStaySitemapEntries:async()=>[]}));
vi.mock('../../content/infrastructure/published',()=>({publishedContent:async()=>[]}));vi.mock('../../products/infrastructure/published',()=>({publishedProducts:async()=>[]}));
vi.mock('../infrastructure/published',()=>({readPublishedNarratives:async()=>[{id:'parent',kind:'JOURNEY',slug:'parent',publishedAt:new Date()},{id:'child',kind:'EXPERIENCE',slug:'child',publishedAt:new Date()}]}));
import sitemap from '../../../app/sitemap';import {parseSearchQuery} from '../../search/search';
test('narratives use their canonical SEO routes and known search filter types',async()=>{
 for(const type of ['journeys','experiences'])expect(parseSearchQuery({q:'روایت سفر',type}).status).toBe('valid');
 const paths=(await sitemap()).map(item=>new URL(item.url).pathname);expect(paths).toContain('/fa/journeys/parent');expect(paths).toContain('/fa/experiences/child');
});
