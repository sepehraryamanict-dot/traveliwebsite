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

test('sleep collection includes only its registered categories, not the rest of camping',()=>{
 expect(resolveCatalogCategory(catalogTaxonomy,'TRAVEL_SHOP',{category:'sleep-essentials',invalid:false})).toEqual({invalid:false,slugs:['sleeping-bags','sleeping-mats']});
 const withPillows=[...catalogTaxonomy,{id:'travel-camping-pillows',storefront:'TRAVEL_SHOP' as const,slug:'camping-pillows',name:'بالش سفری',parentId:'travel-camping',sortOrder:11}];
 expect(resolveCatalogCategory(withPillows,'TRAVEL_SHOP',{category:'sleep-essentials',invalid:false})).toEqual({invalid:false,slugs:['sleeping-bags','sleeping-mats','camping-pillows']});
 expect(resolveCatalogCategory([],'TRAVEL_SHOP',{category:'sleep-essentials',invalid:false})).toEqual({invalid:false,slugs:[]});
 expect(resolveCatalogCategory(catalogTaxonomy,'JEWELI',{category:'sleep-essentials',invalid:false})).toEqual({invalid:true});
});

test('hydration stays empty without registered categories and never falls back to water sports',()=>{
 expect(resolveCatalogCategory(catalogTaxonomy,'TRAVEL_SHOP',{category:'hydration-essentials',invalid:false})).toEqual({invalid:false,slugs:[]});
 expect(resolveCatalogCategory(catalogTaxonomy,'JEWELI',{category:'hydration-essentials',invalid:false})).toEqual({invalid:true});
 expect(resolveCatalogCategory(catalogTaxonomy,'TRAVEL_SHOP',{category:'hydration-essentials',invalid:true})).toEqual({invalid:true});
});

test('hydration combines only registered drinking-equipment categories',()=>{
 const rows=[...catalogTaxonomy,...['water-bottles','flasks','hydration-reservoirs'].map((slug,sortOrder)=>({id:`travel-${slug}`,storefront:'TRAVEL_SHOP' as const,slug,name:slug,parentId:'travel-camping',sortOrder}))];
 expect(resolveCatalogCategory(rows,'TRAVEL_SHOP',{category:'hydration-essentials',invalid:false})).toEqual({invalid:false,slugs:['water-bottles','flasks','hydration-reservoirs']});
 expect(resolveCatalogCategory(rows,'TRAVEL_SHOP',{category:'water-bottles',invalid:false})).toEqual({invalid:false,slugs:['water-bottles']});
});

test('weather collection includes registered clothing and gaiters without unrelated camping products',()=>{
 expect(resolveCatalogCategory(catalogTaxonomy,'TRAVEL_SHOP',{category:'weather-essentials',invalid:false})).toEqual({invalid:false,slugs:['windstoppers','camping-clothing','gaiters']});
 const rows=[...catalogTaxonomy,{id:'travel-rain-ponchos',storefront:'TRAVEL_SHOP' as const,slug:'rain-ponchos',name:'پانچو',parentId:'travel-camping',sortOrder:20}];
 expect(resolveCatalogCategory(rows,'TRAVEL_SHOP',{category:'weather-essentials',invalid:false}).slugs).toEqual(['windstoppers','camping-clothing','gaiters','rain-ponchos']);
 expect(resolveCatalogCategory([],'TRAVEL_SHOP',{category:'weather-essentials',invalid:false})).toEqual({invalid:false,slugs:[]});
 expect(resolveCatalogCategory(catalogTaxonomy,'JEWELI',{category:'weather-essentials',invalid:false})).toEqual({invalid:true});
});

test('packing collection contains backpacks and only adds organizer categories after registration',()=>{
 expect(resolveCatalogCategory(catalogTaxonomy,'TRAVEL_SHOP',{category:'packing-essentials',invalid:false})).toEqual({invalid:false,slugs:['backpacks']});
 const rows=[...catalogTaxonomy,...['packing-organizers','compression-sacks'].map((slug,sortOrder)=>({id:`travel-${slug}`,storefront:'TRAVEL_SHOP' as const,slug,name:slug,parentId:'travel-camping',sortOrder}))];
 expect(resolveCatalogCategory(rows,'TRAVEL_SHOP',{category:'packing-essentials',invalid:false}).slugs).toEqual(['backpacks','packing-organizers','compression-sacks']);
 expect(resolveCatalogCategory([],'TRAVEL_SHOP',{category:'packing-essentials',invalid:false})).toEqual({invalid:false,slugs:[]});
 expect(resolveCatalogCategory(catalogTaxonomy,'JEWELI',{category:'packing-essentials',invalid:false})).toEqual({invalid:true});
});
