import {expect,test} from 'vitest';
import {parseGalleryQuery} from './discovery';
test.each(['public','vip','exclusive'] as const)('accepts only the explicit %s gallery filter',access=>{expect(parseGalleryQuery({access})).toEqual({access,invalid:false});});
test('missing filter means all, but unknown, empty or repeated filters fail closed',()=>{
 expect(parseGalleryQuery({})).toEqual({invalid:false});
 for(const access of ['','admin','PUBLIC',['public','vip']])expect(parseGalleryQuery({access})).toEqual({invalid:true});
});

test('accepts a topic category alongside a membership filter', () => {
  expect(parseGalleryQuery({access:'vip',category:'desert'})).toEqual({ access:'vip', category:'desert', invalid:false });
  expect(parseGalleryQuery({category:['desert','wildlife']})).toEqual({invalid:true});
  expect(parseGalleryQuery({category:'unknown'})).toEqual({invalid:true});
});

test('search survives category/access changes and rejects repeated query values', () => {
 expect(parseGalleryQuery({access:'vip',category:'desert',q:'  نور  '})).toEqual({access:'vip',category:'desert',q:'نور',invalid:false});
 expect(parseGalleryQuery({q:['one','two']})).toEqual({invalid:true});
 expect(parseGalleryQuery({q:'x'.repeat(121)})).toEqual({invalid:true});
});

test('removing one filter preserves every other selection', async () => {
 const { galleryCatalogHref, removeGalleryFilter } = await import('./discovery');
 const filters={access:'vip' as const,category:'desert' as const,q:'نور'};
 expect(galleryCatalogHref(removeGalleryFilter(filters,'category'))).toBe('/fa/gallery?access=vip&q=%D9%86%D9%88%D8%B1#gallery-catalog');
 expect(removeGalleryFilter(filters,'access')).toEqual({category:'desert',q:'نور'});
 expect(removeGalleryFilter(filters,'q')).toEqual({access:'vip',category:'desert'});
 expect(filters.q).toBe('نور');
});

test('normalizes Persian public search without reading protected bodies', async () => {
 const { searchGalleryItems } = await import('./discovery');
 const items=[{id:'one',title:'كوير',publicPreview:'روایت سفر',body:'SECRET'}, {id:'two',title:'کوه',publicPreview:'ياد سفر',body:'کویر'}];
 expect(searchGalleryItems(items,'کویر').map(item=>item.id)).toEqual(['one']);
 expect(searchGalleryItems(items,'یاد').map(item=>item.id)).toEqual(['two']);
 expect(searchGalleryItems(items,'SECRET')).toEqual([]);
 expect(searchGalleryItems(items,'')).toEqual(items);
});
