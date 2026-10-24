import {z} from 'zod';
import {placeId,boundedText} from './validation';
export function normalizePlaceSearch(input:string){return input.normalize('NFKC').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\s\u200c\u200d]+/g,' ').trim().toLowerCase();}
export type DestinationQuery={invalid:boolean;q?:string;country?:string;region?:string;city?:string;category?:string;month?:number;season?:string;view:'list'|'map';page:number;bounds?:{west:number;east:number;south:number;north:number}};
export function parseDestinationQuery(input:Record<string,string|string[]|undefined>,now:Date):DestinationQuery{
 const base:DestinationQuery={invalid:false,view:'list',page:1};
 const parsed=z.object({q:boundedText(200).optional(),country:placeId.optional(),region:placeId.optional(),city:placeId.optional(),category:z.enum(['popular','pristine','historical','natural','photography','short-trip','editor-pick']).optional(),season:z.string().regex(/^(now|[1-9]|1[0-2])$/).optional(),view:z.enum(['list','map']).default('list'),page:z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.number().int().max(10000)).optional(),area:z.literal('1').optional(),west:z.coerce.number().finite().min(-180).max(180).optional(),east:z.coerce.number().finite().min(-180).max(180).optional(),south:z.coerce.number().finite().min(-90).max(90).optional(),north:z.coerce.number().finite().min(-90).max(90).optional()}).safeParse(Object.fromEntries(Object.entries(input).filter(([,v])=>v!==''&&v!==undefined)));
 if(!parsed.success)return {...base,invalid:true};const v=parsed.data;
 if(['west','east','south','north'].some(k=>Array.isArray(input[k])))return {...base,invalid:true};
 const hasBounds=[v.west,v.east,v.south,v.north].some(x=>x!==undefined);
 if(hasBounds&&(!v.area||[v.west,v.east,v.south,v.north].some(x=>x===undefined)||v.south!>=v.north!||v.west===v.east))return {...base,invalid:true};
 if(v.area&&!hasBounds)return {...base,invalid:true};
 return {...base,...(v.q?{q:normalizePlaceSearch(v.q)}:{}),country:v.country,region:v.region,city:v.city,category:v.category,season:v.season,month:v.season==='now'?Number(new Intl.DateTimeFormat('en',{timeZone:'Asia/Tehran',month:'numeric'}).format(now)):v.season?Number(v.season):undefined,view:v.view,page:v.page??1,...(hasBounds?{bounds:{west:v.west!,east:v.east!,south:v.south!,north:v.north!}}:{})};
}
