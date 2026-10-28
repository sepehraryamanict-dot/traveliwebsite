import {Prisma,type PrismaClient} from '@prisma/client';
import {db} from '../../../lib/db';
import {normalizeSearch,type SearchQuery,type SearchResult,type SearchDocument} from '../search';
import {partnerVisibilityAvailable,partnerVisibilitySQL} from '../../partners/infrastructure/visibility';

// Recheck current publication/access rather than trusting a cached projection.
// Out-of-band writes can make a document disappear until reconciliation; they
// cannot expose an old restricted document or a draft through this read model.
export function publicSearchVisibility(partnerGuards=false){return Prisma.sql`(
 (d."sourceType"='content' AND EXISTS (SELECT 1 FROM "Content" c WHERE c.id=d."sourceId" AND c.locale='fa' AND c."publishedRevision"::text=d."sourceVersion" AND c."publishedAt"=d."publishedAt" AND c."publishedTitle"=d.guard->>'title' AND c."publishedBody"=d.guard->>'body' AND c.slug=d.guard->>'slug' AND c.kind=d.guard->>'kind' AND coalesce(c."publishedTour",'null'::jsonb)=d.guard->'tour'))
 OR (d."sourceType"='product' AND EXISTS (SELECT 1 FROM "Product" p WHERE p.id=d."sourceId" AND p."publishedRevisionId"=d."sourceVersion" AND p."publishedAt"=d."publishedAt" AND p."publishedSlug"=d.guard->>'slug'))
 OR (d."sourceType"='gallery' AND EXISTS (SELECT 1 FROM "GalleryItem" i JOIN "Gallery" g ON g.id=i."galleryId" WHERE i.id=d."sourceId" AND g.locale='fa' AND g."entitlementCode"='gallery.public' AND i."galleryId"=d."sourceVersion" AND i.title=d.guard->>'title' AND i."publicPreview"=d.guard->>'preview'))
 OR (d."sourceType"='destination' AND EXISTS (SELECT 1 FROM "Destination" p JOIN "DestinationRevision" r ON r.id=p."publishedRevisionId" AND r."destinationId"=p.id WHERE p.id=d."sourceId" AND r.state='Published' AND p."publishedRevisionId"=d."sourceVersion" AND p."publishedAt"=d."publishedAt" AND p."publishedSlug"=d.guard->>'slug' ${process.env.NODE_ENV==='production'?Prisma.sql`AND p."seedOnly"=false`:Prisma.empty}))
 OR (d."sourceType"='narrative' AND EXISTS (SELECT 1 FROM "Narrative" n JOIN "NarrativeRevision" r ON r.id=n."publishedRevisionId" AND r."narrativeId"=n.id WHERE n.id=d."sourceId" AND n.locale='fa' AND r.state='Published' AND n."publishedRevisionId"=d."sourceVersion" AND n."publishedAt"=d."publishedAt" AND n."publishedSlug"=d.guard->>'slug' AND (
  n.kind='JOURNEY' OR EXISTS (SELECT 1 FROM "Narrative" j JOIN "NarrativeRevision" jr ON jr.id=j."publishedRevisionId" AND jr."narrativeId"=j.id JOIN "PublicSearchDocument" jp ON jp."sourceType"='narrative' AND jp."sourceId"=j.id AND jp.kind='journeys' AND jp."sourceVersion"=j."publishedRevisionId" WHERE j.id=ANY(d."parentIds") AND j.kind='JOURNEY' AND j.locale='fa' AND j."publishedAt" IS NOT NULL AND j."publishedSlug"=jp.guard->>'slug' AND jr.state='Published')
 )))
 ) AND ${partnerGuards?Prisma.sql`(d."sourceType" NOT IN ('product','content') OR (d."sourceType"='product' AND ${partnerVisibilitySQL('PRODUCT',Prisma.sql`d."sourceId"`)}) OR (d."sourceType"='content' AND ${partnerVisibilitySQL('TOUR',Prisma.sql`d."sourceId"`)}))`:Prisma.sql`true`}`;}
export function buildPublicSearchStatements(query:SearchQuery,partnerGuards=false){
 const terms=normalizeSearch(query.q).split(' ');const literal=(value:string)=>'%'+value.replace(/[\\%_]/g,'\\$&')+'%';
 const predicates=[publicSearchVisibility(partnerGuards),...terms.map(term=>Prisma.sql`(d."normalizedTitle" LIKE ${literal(term)} OR d."normalizedText" LIKE ${literal(term)})`)];
 if(query.type!=='all')predicates.push(Prisma.sql`d.kind=${query.type}`);
 const score=Prisma.join(terms.map(term=>Prisma.sql`CASE WHEN d."normalizedTitle" LIKE ${literal(term)} THEN 3 WHEN d."normalizedText" LIKE ${literal(term)} THEN 1 ELSE 0 END`),' + ');
 const order=query.sort==='newest'?Prisma.sql`coalesce(d."publishedAt",TIMESTAMP '1970-01-01') DESC`:Prisma.sql`(${score}) DESC`;
 const where=Prisma.join(predicates,' AND ');
 return {count:Prisma.sql`SELECT count(*)::int AS total,EXISTS(SELECT 1 FROM "PublicSearchState" WHERE id='public-fa') AS initialized FROM "PublicSearchDocument" d WHERE ${where}`,
  items:Prisma.sql`SELECT d."sourceId" AS id,d.kind,d.title,d.text,d.href,d."publishedAt" FROM "PublicSearchDocument" d WHERE ${where} ORDER BY ${order},d.kind COLLATE traveli_search_en,d."sourceId" COLLATE traveli_search_en LIMIT 12 OFFSET ${(query.page-1)*12}`};
}
export class PostgresPublicSearchProvider{
 constructor(private client:PrismaClient=db){}
 async search(query:SearchQuery):Promise<SearchResult>{
  if(query.status!=='valid')return {items:[],total:0,pageCount:0};
  if(!Number.isSafeInteger(query.page)||query.page<1||query.page>10000)throw new Error('INVALID_SEARCH_PAGE');
  const sql=buildPublicSearchStatements(query,await partnerVisibilityAvailable(this.client));
  const [count,rows]=await this.client.$transaction([this.client.$queryRaw<{total:number;initialized:boolean}[]>(sql.count),this.client.$queryRaw<(Omit<SearchDocument,'publishedAt'>&{publishedAt:Date|null})[]>(sql.items)],{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
  if(!count[0]?.initialized)throw new Error('PUBLIC_SEARCH_INDEX_NOT_INITIALIZED');
  const total=count[0].total;
  return {total,pageCount:Math.ceil(total/12),items:rows.map(({publishedAt,...doc})=>({...doc,...(publishedAt?{publishedAt}:{}),excerpt:[...doc.text.replace(/\s+/g,' ').trim()].slice(0,160).join('')}))};
 }
}
