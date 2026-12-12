import type { CatalogQuery, Storefront } from './types';
import {equipmentCollections} from './equipment-collections';
export type CategoryNode = {id:string;storefront:Storefront;slug:string;name:string;parentId:string|null;sortOrder:number};
const jewelNames=[['necklaces','Necklaces'],['earrings','Earrings'],['bracelets','Bracelets'],['rings','Rings'],['other','Other']] as const;
const travelGroups=[
 ['hiking','Hiking',[['hiking-boots','بوت کوهنوردی'],['windstoppers','وینداستاپر'],['hiking-pants','شلوار کوهنوردی'],['trekking-shoes','کفش ترکینگ'],['gaiters','گتر'],['trekking-poles','باتوم']]],
 ['camping','Camping',[['tents','چادر'],['sleeping-bags','کیسه خواب'],['tables-chairs','میز و صندلی'],['cookware','لوازم آشپزی'],['backpacks','کوله'],['camping-footwear','کفش'],['camping-clothing','لباس'],['sleeping-mats','زیرانداز'],['lighting','روشنایی'],['camping-tools','ابزار']]],
 ['yoga-sports','Yoga & Sports',[]],['water-sports','Water Sports',[['fishing','ماهیگیری'],['paddleboards','پدل‌برد'],['surfing','موج‌سواری'],['swimming','شنا'],['boats','قایق']]],['gadgets-tools','Gadgets & Tools',[]],
] as const;
export const catalogTaxonomy:readonly CategoryNode[]=[
 ...jewelNames.map(([slug,name],sortOrder)=>({id:`jeweli-${slug}`,storefront:'JEWELI' as const,slug,name,parentId:null,sortOrder})),
 ...travelGroups.flatMap(([slug,name,children],sortOrder)=>[
  {id:`travel-${slug}`,storefront:'TRAVEL_SHOP' as const,slug,name,parentId:null,sortOrder},
  ...children.map(([childSlug,childName],index)=>({id:`travel-${childSlug}`,storefront:'TRAVEL_SHOP' as const,slug:childSlug,name:childName,parentId:`travel-${slug}`,sortOrder:index})),
 ]),
];
export function categorySlugs(rows:readonly CategoryNode[],storefront:Storefront,slug:string):string[]|null {
 const root=rows.find(row=>row.storefront===storefront&&row.slug===slug); if(!root)return null;
 return [root.slug,...rows.filter(row=>row.storefront===storefront&&row.parentId===root.id).sort((a,b)=>a.sortOrder-b.sortOrder||a.slug.localeCompare(b.slug)).map(row=>row.slug)];
}
export function resolveCatalogCategory(rows:readonly CategoryNode[],storefront:Storefront,query:CatalogQuery):{invalid:boolean;slugs?:string[]} {
 if(query.invalid)return {invalid:true}; if(!query.category)return {invalid:false};
 const collection=storefront==='TRAVEL_SHOP'?equipmentCollections.find(row=>row.slug===query.category):undefined;
 if(collection){
  const slugs=collection.categories.flatMap(category=>categorySlugs(rows,storefront,category.slug)??[]);
  return {invalid:false,slugs:[...new Set(slugs)]};
 }
 const slugs=categorySlugs(rows,storefront,query.category); return slugs?{invalid:false,slugs}:{invalid:true};
}
