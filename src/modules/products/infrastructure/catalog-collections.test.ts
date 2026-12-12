import {expect,test,vi} from 'vitest';
import {buildCatalogStatements} from './catalog-page';
import {catalogTaxonomy,resolveCatalogCategory} from '../domain/taxonomy';

vi.mock('../../../lib/db',()=>({db:{}}));

test('sleep category restrictions apply to both count and paginated products with rating filters',()=>{
 const query={category:'sleep-essentials',invalid:false};
 const selection=resolveCatalogCategory(catalogTaxonomy,'TRAVEL_SHOP',query);
 const sql=buildCatalogStatements('TRAVEL_SHOP',selection.slugs,{query,pagination:{page:2,size:24,invalid:false},ratingQuery:{minRating:4,sort:'rating',invalid:false}},true);
 for(const statement of [sql.count,sql.items]){
  expect(statement.text).toContain("r.definition->>'categorySlug' IN");
  expect(statement.values).toEqual(expect.arrayContaining(['TRAVEL_SHOP','sleeping-bags','sleeping-mats',4]));
  expect(statement.values).not.toContain('camping');
  expect(statement.text).toContain('p."publishedAt" IS NOT NULL');
 }
 expect(sql.items.text).toContain('LIMIT 24 OFFSET');
 expect(sql.items.values.at(-1)).toBe(24);
});

test('a collection without registered categories returns no rows rather than the whole catalog or invalid SQL',()=>{
 const sql=buildCatalogStatements('TRAVEL_SHOP',[],{query:{category:'sleep-essentials',invalid:false},pagination:{page:1,size:24,invalid:false}},false);
 expect(sql.count.text).toContain('AND false');
 expect(sql.items.text).toContain('AND false');
 expect(sql.items.text).not.toContain('IN ()');
});

test('unregistered hydration categories restrict both count and products to zero rows',()=>{
 const query={category:'hydration-essentials',invalid:false};
 const selection=resolveCatalogCategory(catalogTaxonomy,'TRAVEL_SHOP',query);
 const sql=buildCatalogStatements('TRAVEL_SHOP',selection.slugs,{query,pagination:{page:1,size:24,invalid:false}},true);
 for(const statement of [sql.count,sql.items]){
  expect(statement.text).toContain('AND false');
  expect(statement.values).not.toContain('water-sports');
 }
});

test('weather filters constrain counts and products to the same registered categories',()=>{
 const query={category:'weather-essentials',invalid:false};
 const selection=resolveCatalogCategory(catalogTaxonomy,'TRAVEL_SHOP',query);
 const sql=buildCatalogStatements('TRAVEL_SHOP',selection.slugs,{query,pagination:{page:1,size:24,invalid:false}},true);
 for(const statement of [sql.count,sql.items]){
  expect(statement.values).toEqual(expect.arrayContaining(['windstoppers','camping-clothing','gaiters']));
  expect(statement.values).not.toContain('camping');
  expect(statement.values).not.toContain('tents');
 }
});

test('packing counts and products are restricted to registered backpack categories',()=>{
 const query={category:'packing-essentials',invalid:false};
 const selection=resolveCatalogCategory(catalogTaxonomy,'TRAVEL_SHOP',query);
 const sql=buildCatalogStatements('TRAVEL_SHOP',selection.slugs,{query,pagination:{page:1,size:24,invalid:false}},true);
 for(const statement of [sql.count,sql.items]){
  expect(statement.values).toContain('backpacks');
  expect(statement.values).not.toContain('camping');
  expect(statement.values).not.toContain('tents');
  expect(statement.values).not.toContain('packing-organizers');
 }
});
