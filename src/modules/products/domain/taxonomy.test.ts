import { expect, test } from 'vitest';
import { catalogTaxonomy, categorySlugs, resolveCatalogCategory } from './taxonomy';
test('exposes requested product choices without treating collections as a product type',()=>{
 expect(catalogTaxonomy.filter(c=>c.storefront==='JEWELI'&&!c.parentId).map(c=>c.name)).toEqual(['Necklaces','Earrings','Bracelets','Rings','Other']);
 expect(catalogTaxonomy.filter(c=>c.storefront==='TRAVEL_SHOP'&&!c.parentId).map(c=>c.name)).toEqual(['Hiking','Camping','Yoga & Sports','Water Sports','Gadgets & Tools']);
 expect(catalogTaxonomy.filter(c=>c.parentId)).toHaveLength(21);
 expect(categorySlugs(catalogTaxonomy,'TRAVEL_SHOP','hiking')).toEqual(['hiking','hiking-boots','windstoppers','hiking-pants','trekking-shoes','gaiters','trekking-poles']);
 expect(categorySlugs(catalogTaxonomy,'TRAVEL_SHOP','water-sports')).toEqual(['water-sports','fishing','paddleboards','surfing','swimming','boats']);
 expect(categorySlugs(catalogTaxonomy,'TRAVEL_SHOP','camping')).toEqual(['camping','tents','sleeping-bags','tables-chairs','cookware','backpacks','camping-footwear','camping-clothing','sleeping-mats','lighting','camping-tools']);
 expect(categorySlugs(catalogTaxonomy,'TRAVEL_SHOP','yoga-sports')).toEqual(['yoga-sports']);
 expect(categorySlugs(catalogTaxonomy,'JEWELI','collections')).toBeNull();
});
test('resolves unknown and invalid filters without treating them as an unfiltered catalog',()=>{
 expect(resolveCatalogCategory(catalogTaxonomy,'JEWELI',{category:'unknown',invalid:false})).toEqual({invalid:true});
 expect(resolveCatalogCategory(catalogTaxonomy,'JEWELI',{invalid:true})).toEqual({invalid:true});
 expect(resolveCatalogCategory(catalogTaxonomy,'JEWELI',{invalid:false})).toEqual({invalid:false});
 expect(resolveCatalogCategory(catalogTaxonomy,'TRAVEL_SHOP',{category:'gaiters',invalid:false})).toEqual({invalid:false,slugs:['gaiters']});
});
