import {Prisma,type PrismaClient} from '@prisma/client';
import {z} from 'zod';
import {db} from '../../../lib/db';
import {PublicReadCache,publicReadCache} from '../../operations/public-read-cache';
import {readPublicReadVersion} from '../../operations/public-read-version';
import {parseDestination,publicDestinationDefinition,type PublicDestinationDefinition} from '../domain/destination';
import {parseDestinationQuery,type DestinationQuery} from '../domain/discovery';
import {placeId,boundedText} from '../domain/validation';
import {destinationMediaProvider} from '../media';
type Geography={primary:{id:string;kind:string;name:string;slug:string};country:{id:string;name:string};region?:{id:string;name:string}};
export type PublicDestination=PublicDestinationDefinition&{id:string;publishedAt:Date;geography:Geography;href:string};
export type DestinationMenuItem={id:string;title:string;href:string;publicImageUrl?:string};
export type DestinationMarker={id:string;title:string;href:string;point:{latitude:number;longitude:number};approximate:boolean};
export type DestinationDiscovery={invalid:boolean;items:PublicDestination[];total:number;pageSize:12;markers:DestinationMarker[];truncated:boolean;sections:{key:string;title:string;href:string;items:PublicDestination[]}[]};
const identity=z.object({id:placeId,name:boundedText(180)});
const geography=z.object({primary:identity.extend({kind:z.enum(['CITY','REGION']),slug:placeId}),country:identity,region:identity.optional()});
type Row={id:string;publishedSlug:string;publishedAt:Date;definition:Prisma.JsonValue};
function project(row:Row):PublicDestination|null{try{const {geography:g,...definition}=row.definition as Record<string,unknown>;const parsed=parseDestination(definition);if(parsed.slug!==row.publishedSlug)return null;const location=publicDestinationDefinition(parsed);return {...location,id:row.id,publishedAt:row.publishedAt,geography:geography.parse(g),href:'/fa/destinations/'+row.publishedSlug};}catch{return null;}}
const base=()=>Prisma.sql`d."publishedAt" IS NOT NULL AND d."publishedSlug" IS NOT NULL AND r."state"='Published' ${process.env.NODE_ENV==='production'?Prisma.sql`AND d."seedOnly"=false`:Prisma.empty}`;
function predicates(q:DestinationQuery){const parts:Prisma.Sql[]=[base()];
 if(q.q)parts.push(Prisma.sql`d."publishedSearchText" LIKE ${'%'+q.q.replace(/[\\%_]/g,'\\$&')+'%'}`);
 for(const [field,id]of [['COUNTRY',q.country],['REGION',q.region],['CITY',q.city]]as const)if(id)parts.push(Prisma.sql`EXISTS (SELECT 1 FROM "PublishedDestinationPlace" p WHERE p."destinationId"=d.id AND p."revisionId"=r.id AND p."placeId"=${id} AND ${field==='CITY'?Prisma.sql`p.role IN ('CITY','NEARBY_CITY')`:Prisma.sql`p.role=${field}`})`);
 const category=q.category;if(category&&['pristine','historical','natural','photography'].includes(category))parts.push(Prisma.sql`r.definition->'categories' @> ${JSON.stringify([category.toUpperCase()])}::jsonb`);
 if(category==='popular')parts.push(Prisma.sql`r.definition->>'popular'='true'`);if(category==='short-trip')parts.push(Prisma.sql`r.definition->>'shortTrip'='true'`);if(category==='editor-pick')parts.push(Prisma.sql`r.definition->>'editorPick'='true'`);
 if(q.month)parts.push(Prisma.sql`r.definition->'bestMonths' @> ${JSON.stringify([q.month])}::jsonb`);
 if(q.bounds){const b=q.bounds,lat=Prisma.sql`(CASE r.definition->>'locationMode' WHEN 'EXACT' THEN r.definition->'exactPoint'->>'latitude' WHEN 'APPROXIMATE' THEN r.definition->'approximatePoint'->>'latitude' END)::double precision`,lng=Prisma.sql`(CASE r.definition->>'locationMode' WHEN 'EXACT' THEN r.definition->'exactPoint'->>'longitude' WHEN 'APPROXIMATE' THEN r.definition->'approximatePoint'->>'longitude' END)::double precision`;parts.push(Prisma.sql`${lat} BETWEEN ${b.south} AND ${b.north}`);parts.push(b.west>b.east?Prisma.sql`(${lng}>=${b.west} OR ${lng}<=${b.east})`:Prisma.sql`${lng} BETWEEN ${b.west} AND ${b.east}`);}
 return Prisma.join(parts,' AND ');
}
const from=Prisma.sql`FROM "Destination" d JOIN "DestinationRevision" r ON r.id=d."publishedRevisionId" AND r."destinationId"=d.id`;
async function checkedMedia(items:PublicDestination[],client:PrismaClient){const ids=[...new Set(items.flatMap(d=>d.media.map(m=>m.mediaId)))];if(!ids.length)return items;const assets=await client.mediaAsset.findMany({where:{id:{in:ids},visibility:'public'},select:{id:true,storageKey:true}});const allowed=new Set(assets.filter(a=>destinationMediaProvider.supports(a.storageKey)).map(a=>a.id));return items.map(d=>({...d,media:d.media.filter(m=>allowed.has(m.mediaId))}));}
async function readRows(client:PrismaClient,q:DestinationQuery,limit:number,offset=0,markers=false,attractions=false){return client.$queryRaw<Row[]>(Prisma.sql`SELECT d.id,d."publishedSlug",d."publishedAt",r.definition ${from} WHERE ${predicates(q)} ${markers?Prisma.sql`AND r.definition->>'locationMode' IN ('EXACT','APPROXIMATE')`:Prisma.empty} ${attractions?Prisma.sql`AND d.kind='ATTRACTION'`:Prisma.empty} ORDER BY d."publishedFeaturedOrder" ASC NULLS LAST,d."publishedAt" DESC,d.id LIMIT ${limit} OFFSET ${offset}`);}
export async function readCityAttractions(cityId:string,client:PrismaClient=db){placeId.parse(cityId);const groups=[];for(const[category,title]of [['pristine','طبیعت بکر'],['historical','جاذبه‌های تاریخی'],['natural','جاذبه‌های طبیعی'],['photography','لوکیشن‌های عکاسی']]){const query=parseDestinationQuery({city:cityId,category},new Date());const items=await checkedMedia((await readRows(client,query,6,0,false,true)).flatMap(r=>{const d=project(r);return d?[d]:[];}),client);groups.push({category,title,items,href:'/fa/destinations?'+new URLSearchParams({city:cityId,category})});}return groups;}
export async function readCityPageLinks(ids:string[],client:PrismaClient=db){if(!ids.length)return [];const rows=await client.$queryRaw<Row[]>(Prisma.sql`SELECT d.id,d."publishedSlug",d."publishedAt",r.definition ${from} WHERE ${base()} AND d."publishedCityId" IN (${Prisma.join(ids.slice(0,20))}) LIMIT 20`);return rows.flatMap(r=>{const d=project(r);return d?[{id:d.primaryPlaceId,title:d.title,href:d.href}]:[];});}
async function compatible(q:DestinationQuery,client:PrismaClient){for(const [kind,id]of [['COUNTRY',q.country],['REGION',q.region],['CITY',q.city]]as const){if(!id)continue;const p=await client.travelPlace.findUnique({where:{id}});if(!p||p.kind!==kind||p.status!=='ACTIVE'||(q.country&&p.countryId!==q.country)||(kind==='CITY'&&q.region&&p.parentId!==q.region))return false;}return true;}
export async function readPublishedDestination(slug:string,client:PrismaClient=db){if(!placeId.safeParse(slug).success)return null;const rows=await client.$queryRaw<Row[]>(Prisma.sql`SELECT d.id,d."publishedSlug",d."publishedAt",r.definition ${from} WHERE ${base()} AND d."publishedSlug"=${slug} LIMIT 1`);const d=rows[0]?project(rows[0]):null;return d?(await checkedMedia([d],client))[0]:null;}
export async function readDestinationMenu(client:PrismaClient=db,cache:PublicReadCache|null=client===db?publicReadCache:null):Promise<DestinationMenuItem[]>{
 const load=async()=>(await readRows(client,parseDestinationQuery({},new Date()),5)).flatMap(row=>{const d=project(row);return d?[{id:d.id,title:d.title,href:d.href}]:[];});
 if(!cache)return load();const version=await readPublicReadVersion(client,'destination-menu:fa');return version===null?load():cache.read('destination-menu:fa',version,load);
}
export async function readDestinationIndex(client:PrismaClient=db){
 const items:PublicDestination[]=[];let cursor:string|null=null;
 // Keyset batches, not a silent global cap or an offset over a mutable ranking.
 for(;;){const rows:Row[]=await client.$queryRaw<Row[]>(Prisma.sql`SELECT d.id,d."publishedSlug",d."publishedAt",r.definition ${from} WHERE ${base()} ${cursor?Prisma.sql`AND d.id>${cursor}`:Prisma.empty} ORDER BY d.id LIMIT 1000`);items.push(...await checkedMedia(rows.flatMap(row=>{const d=project(row);return d?[d]:[];}),client));if(rows.length<1000)break;cursor=rows[rows.length-1].id;}
 return items;
}
export async function discoverDestinations(q:DestinationQuery,now:Date,client:PrismaClient=db):Promise<DestinationDiscovery>{
 const empty:DestinationDiscovery={invalid:true,items:[],total:0,pageSize:12,markers:[],truncated:false,sections:[]};if(q.invalid||!await compatible(q,client))return empty;
 const [count,rows,markerRows]=await Promise.all([client.$queryRaw<{total:bigint}[]>(Prisma.sql`SELECT count(*) AS total ${from} WHERE ${predicates(q)}`),readRows(client,q,12,(q.page-1)*12),readRows(client,q,201,0,true)]);
 const markers=markerRows.slice(0,200).flatMap(row=>{const d=project(row);return d&&d.location.mode!=='HIDDEN'?[{id:d.id,title:d.title,href:d.href,point:d.location.point,approximate:d.location.mode==='APPROXIMATE'}]:[];});
 const overview=!q.q&&!q.country&&!q.region&&!q.city&&!q.category&&!q.month&&!q.bounds&&q.page===1;
 const sections:DestinationDiscovery['sections']=[];
 if(overview){const definitions=[['popular','مقاصد پربازدید'],['pristine','مقاصد بکر طبیعت‌گردی'],['historical','جاذبه‌های تاریخی'],['natural','جاذبه‌های طبیعی'],['photography','لوکیشن‌های عکاسی'],['season','مناسب این فصل'],['short-trip','سفرهای کوتاه و آخرهفته'],['editor-pick','پیشنهاد تراولی']];for(const[key,title]of definitions){const sectionQuery=key==='season'?parseDestinationQuery({season:'now'},now):{...q,category:key};let items=(await readRows(client,sectionQuery,6)).flatMap(r=>{const p=project(r);return p?[p]:[];});let heading=title,href=key==='season'?'/fa/destinations?season=now':'/fa/destinations?category='+key;if(key==='popular'&&!items.length){heading='مقاصد پیشنهادی';href='/fa/destinations';items=rows.slice(0,6).flatMap(r=>{const p=project(r);return p?[p]:[];});}sections.push({key,title:heading,href,items});}}
 const items=rows.flatMap(r=>{const p=project(r);return p?[p]:[];});const checked=await checkedMedia([...items,...sections.flatMap(s=>s.items)],client);const byId=new Map(checked.map(d=>[d.id,d]));
 return {invalid:false,items:items.map(d=>byId.get(d.id)!),total:Number(count[0]?.total??0),pageSize:12,markers,truncated:markerRows.length>200,sections:sections.map(s=>({...s,items:s.items.map(d=>byId.get(d.id)!)}))};
}
