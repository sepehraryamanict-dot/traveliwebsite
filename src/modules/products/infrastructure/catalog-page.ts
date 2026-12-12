import {Prisma,type PrismaClient} from '@prisma/client';
import {db} from '../../../lib/db';
import {correlationId,logEvent} from '../../../lib/observability/logging';
import type {CatalogQuery,PublicProduct,Storefront} from '../domain/types';
import type {CatalogPagination} from '../domain/pagination';
import type {RatingQuery,RatingSummaries} from '../../ratings/domain/types';
import {resolveCatalogCategory} from '../domain/taxonomy';
import {projectPublishedProduct} from './published';
import {readPublicTaxonomy} from './public-taxonomy';
import {publicSupplyPredicate} from '../../partners/infrastructure/visibility';

export type CatalogPageOptions={query:CatalogQuery;pagination:CatalogPagination;ratingQuery?:RatingQuery;destination?:string};
export type CatalogPage={items:PublicProduct[];total:number;page:number;pageCount:number;invalid:boolean;ratingStatus:'ready'|'unavailable'|'not-applicable';ratings?:RatingSummaries};
type Row={id:string;publishedAt:Date;publishedSlug:string;definition:Prisma.JsonValue;rc:number;rs:string};
export function buildCatalogStatements(storefront:Storefront,slugs:string[]|undefined,options:CatalogPageOptions,useRatings:boolean,visibility:Prisma.Sql=Prisma.sql`true`){
 const filters:Prisma.Sql[]=[visibility,Prisma.sql`p.storefront=${storefront}::"ProductStorefront"`,Prisma.sql`p."publishedAt" IS NOT NULL AND p."publishedSlug" IS NOT NULL`];
 if(slugs)filters.push(slugs.length?Prisma.sql`r.definition->>'categorySlug' IN (${Prisma.join(slugs)})`:Prisma.sql`false`);
 if(storefront==='SOUVENIR_SHOP'){
  filters.push(Prisma.sql`jsonb_typeof(r.definition->'souvenir')='object'`);
  if(options.destination)filters.push(Prisma.sql`r.definition->'souvenir'->>'destinationSlug'=${options.destination}`);
 }
 const ratingQuery=options.ratingQuery??{sort:'default',invalid:false};
 const base=Prisma.sql`WITH products AS (
  SELECT p.id,p."publishedAt",p."publishedSlug",r.definition FROM "Product" p JOIN "ProductRevision" r ON r.id=p."publishedRevisionId" AND r."productId"=p.id WHERE ${Prisma.join(filters,' AND ')}
 ), candidates AS (
  SELECT b.*,${useRatings?Prisma.sql`coalesce(r.rc,0)::int AS rc,coalesce(r.rs,0)::bigint AS rs`:Prisma.sql`0::int AS rc,0::bigint AS rs`} FROM products b
  ${useRatings?Prisma.sql`LEFT JOIN (SELECT r."productId",count(*)::int AS rc,sum(r.score)::bigint AS rs FROM "ProductRating" r JOIN users u ON u.id=r."userId" JOIN products p ON p.id=r."productId" WHERE r.visibility='PUBLISHED' AND u."deletedAt" IS NULL GROUP BY r."productId") r ON r."productId"=b.id`:Prisma.empty}
 ), filtered AS (SELECT c.* FROM candidates c ${useRatings&&ratingQuery.minRating?Prisma.sql`WHERE c.rc>0 AND c.rs>=${ratingQuery.minRating}::bigint*c.rc`:Prisma.empty})`;
 let order=Prisma.sql`c."publishedAt" DESC,c.id COLLATE "C" ASC`;
 if(useRatings&&ratingQuery.sort==='rating-count')order=Prisma.sql`c.rc DESC,c.id COLLATE "C" ASC`;
 if(useRatings&&ratingQuery.sort==='rating'){
  // 50 fractional digits distinguish all fractions whose counts fit the int
  // contract, unlike rounded displayed averages. Preserve exact ratio ties.
  order=Prisma.sql`CASE WHEN c.rc>0 THEN c.rs::numeric(100,50)/c.rc::numeric(100,50) ELSE NULL END DESC NULLS LAST,c.rc DESC,c.id COLLATE "C" ASC`;
 }
 return {count:Prisma.sql`${base} SELECT count(*)::int AS total FROM filtered`,items:Prisma.sql`${base} SELECT c.id,c."publishedAt",c."publishedSlug",c.definition,c.rc,c.rs::text FROM filtered c ORDER BY ${order} LIMIT 24 OFFSET ${(options.pagination.page-1)*24}`};
}
export async function readCatalogPage(storefront:Storefront,options:CatalogPageOptions,client:PrismaClient=db):Promise<CatalogPage>{
 const page=options.pagination.page,ratingQuery=options.ratingQuery??{sort:'default',invalid:false};
 const empty:CatalogPage={items:[],total:0,page,pageCount:0,invalid:true,ratingStatus:storefront==='JEWELI'?'not-applicable':'ready'};
 if(options.query.invalid||options.pagination.invalid||options.pagination.size!==24||!Number.isSafeInteger(page)||page<1||page>10000||ratingQuery.invalid)return empty;
 let slugs:string[]|undefined;
 if(options.query.category){
  if(storefront==='SOUVENIR_SHOP')slugs=[options.query.category];
  else{const category=resolveCatalogCategory(await readPublicTaxonomy(storefront,client),storefront,options.query);if(category.invalid)return empty;slugs=category.slugs;}
 }
 const visibility=await publicSupplyPredicate(client,'PRODUCT',Prisma.sql`p.id`);
 const execute=async(useRatings:boolean,unavailable=false):Promise<CatalogPage>=>{
  const sql=buildCatalogStatements(storefront,slugs,options,useRatings,visibility);
  const [count,rows]=await client.$transaction([client.$queryRaw<{total:number}[]>(sql.count),client.$queryRaw<Row[]>(sql.items)],{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
  const items=rows.flatMap(row=>{const p=projectPublishedProduct({...row,publishedRevision:{definition:row.definition}});return p?[p]:[];});
  const total=count[0]?.total??0;const ratings:RatingSummaries=unavailable?{status:'unavailable'}:{status:'ready',byProductId:Object.fromEntries(rows.map(r=>[r.id,{count:r.rc,sum:r.rs,average:r.rc?Number(r.rs)/r.rc:null}]))};
  return {items,total,page,pageCount:Math.ceil(total/24),invalid:false,ratingStatus:storefront==='JEWELI'?'not-applicable':unavailable?'unavailable':'ready',...(storefront!=='JEWELI'?{ratings}:{})};
 };
 if(storefront==='JEWELI')return execute(false);
 try{return await execute(true);}catch{logEvent('error','catalog.ratings_unavailable',{requestId:correlationId(null)});return execute(false,true);}
}
export async function readSouvenirFacets(client:PrismaClient=db){
 const visibility=await publicSupplyPredicate(client,'PRODUCT',Prisma.sql`p.id`);
 // DISTINCT projects only small filter metadata, never full product bodies.
 const rows=await client.$queryRaw<{categorySlug:string;categoryName:string;destinationSlug:string;destinationName:string}[]>`SELECT DISTINCT r.definition->>'categorySlug' AS "categorySlug",r.definition->>'categoryName' AS "categoryName",r.definition->'souvenir'->>'destinationSlug' AS "destinationSlug",r.definition->'souvenir'->>'destinationName' AS "destinationName" FROM "Product" p JOIN "ProductRevision" r ON r.id=p."publishedRevisionId" AND r."productId"=p.id WHERE p.storefront='SOUVENIR_SHOP' AND p."publishedAt" IS NOT NULL AND p."publishedSlug" IS NOT NULL AND jsonb_typeof(r.definition->'souvenir')='object' AND ${visibility}`;
 return {categories:[...new Map(rows.map(r=>[r.categorySlug,r.categoryName])).entries()],destinations:[...new Map(rows.map(r=>[r.destinationSlug,r.destinationName])).entries()]};
}
