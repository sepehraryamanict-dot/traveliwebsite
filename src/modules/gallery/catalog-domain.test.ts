import {expect,test} from 'vitest';
import {catalogQuery,photoCatalogInput,previewVariant,assertCatalogTransition} from './catalog-domain';
test('catalog query validates dynamic slugs, pagination and repeated parameters',()=>{
 expect(catalogQuery({category:'new-editorial',page:'2',sort:'oldest'})).toMatchObject({category:'new-editorial',page:2,sort:'oldest',invalid:false});
 for(const q of [{page:'0'},{page:'100001'},{sort:'random'},{destination:['a','b']},{category:'../bad'}])expect(catalogQuery(q).invalid).toBe(true);
});
test('catalog relationships reject duplicates and primary/related overlap',()=>{
 const base={title:'اثر',publicPreview:'شرح',protectedBody:'روایت',galleryId:'public',mediaId:'master',alt:'تصویر',primaryDestinationId:'lut'};
 expect(photoCatalogInput.safeParse({...base,relatedDestinationIds:['lut']}).success).toBe(false);
 expect(photoCatalogInput.safeParse({...base,relatedDestinationIds:['a','a']}).success).toBe(false);
 expect(photoCatalogInput.parse(base).relatedDestinationIds).toEqual([]);
});
test('preview policy never promotes membership to original delivery',()=>{
 expect(previewVariant('public',false)).toBe('previewMediaId');
 expect(previewVariant('vip',false)).toBe('blurredMediaId');
 expect(previewVariant('exclusive',true)).toBe('lowResMediaId');
 expect(previewVariant('exclusive',false)).toBe('blurredMediaId');
});
test('publication requires explicit review and versioned transitions',()=>{
 expect(()=>assertCatalogTransition('Draft','Published')).toThrow('INVALID_TRANSITION');
 expect(assertCatalogTransition('Review','Published')).toBe('Published');
 expect(assertCatalogTransition('Published','Unpublished')).toBe('Unpublished');
});
