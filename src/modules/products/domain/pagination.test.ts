import {expect,test} from 'vitest';
import {parseCatalogPagination,catalogPageHref} from './pagination';
test('defaults to the first bounded page and rejects duplicated or unsafe offsets',()=>{
 expect(parseCatalogPagination({})).toEqual({page:1,size:24,invalid:false});
 expect(parseCatalogPagination({page:'2'})).toEqual({page:2,size:24,invalid:false});
 for(const page of ['0','-1','10001','1.5','abc',['1','2']])expect(parseCatalogPagination({page})).toMatchObject({invalid:true});
});
test('pagination preserves only real filters and resets when forms omit page',()=>{
 expect(catalogPageHref('/fa/travel-shop',{category:'camping',sort:'rating',minRating:'4',page:'9',unknown:'secret'},2)).toBe('/fa/travel-shop?category=camping&minRating=4&sort=rating&page=2#store-catalog');
 expect(catalogPageHref('/fa/souvenirs',{destination:'kerman',category:''},1)).toBe('/fa/souvenirs?destination=kerman#souvenir-catalog');
 expect(()=>catalogPageHref('/fa/jeweli',{},0)).toThrow();
});
