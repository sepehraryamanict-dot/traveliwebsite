import {z} from 'zod';
const id=z.string().min(1).max(120).regex(/^[a-zA-Z0-9_-]+$/);
export function parseComparisonIds(value:unknown):string[]{
 if(value===undefined)return [];
 const values=typeof value==='string'?value.split(','):value;
 return z.array(id).max(4).refine(ids=>new Set(ids).size===ids.length,'Duplicate selection').parse(values);
}
export function assertComparable(products:readonly {id:string;storefront:string;categoryId:string}[]){
 if(products.length<2||products.length>4||new Set(products.map(p=>p.id)).size!==products.length||products.some(p=>!['TRAVEL_SHOP','SOUVENIR_SHOP'].includes(p.storefront)||p.storefront!==products[0].storefront||p.categoryId!==products[0].categoryId))throw new Error('INCOMPATIBLE_COMPARISON');
}
