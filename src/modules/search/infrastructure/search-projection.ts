import {Prisma,type PrismaClient} from '@prisma/client';
import {normalizeSearch,type SearchDocument} from '../search';
import {projectPublishedProduct} from '../../products/infrastructure/published';
import {storefrontPaths} from '../../products/domain/types';
import {contentPublicPath} from '../../content/domain/pages';
import {parseContactPage} from '../../content/domain/contact-links';
import { newsSearchText } from '../../content/domain/travel-news';
import {eliSearchText} from '../../content/domain/eli-page';
import {tourPublicationSchema} from '../../tours/domain/validation';
import {narrativeInput} from '../../narrative/domain/validation';
import {narrativePath} from '../../narrative/domain/types';
import {readPublishedDestination} from '../../destinations/infrastructure/published';
import {visibleSupplyIds} from '../../partners/infrastructure/visibility';

export type SearchSource='content'|'product'|'narrative'|'destination'|'gallery';
type Tx=Prisma.TransactionClient;
type Projection={document:SearchDocument;version:string;guard:Record<string,unknown>;parents?:string[]};
export async function searchSchemaAvailable(client:Pick<Tx,'$queryRaw'>){return (await client.$queryRaw<{available:boolean}[]>`SELECT to_regclass('"PublicSearchDocument"') IS NOT NULL AS available`)[0].available;}
async function sourceDocument(tx:Tx,source:SearchSource,id:string):Promise<Projection|null>{
 if(source==='content'){
  if(!(await visibleSupplyIds(tx,'TOUR',[id])).has(id))return null;
  const row=await tx.content.findUnique({where:{id}});if(!row||row.locale!=='fa'||!row.publishedAt||row.publishedTitle===null||row.publishedBody===null||row.publishedRevision===null)return null;
  if(row.kind==='tours'&&row.publishedTour!==null&&!tourPublicationSchema.safeParse(row.publishedTour).success)return null;
  const href=contentPublicPath(row.kind,row.slug);if(!href)return null;
  return {version:String(row.publishedRevision),guard:{title:row.publishedTitle,body:row.publishedBody,slug:row.slug,kind:row.kind,locale:row.locale,tour:row.publishedTour},document:{id,kind:row.kind==='page'?'pages':row.kind as SearchDocument['kind'],title:row.publishedTitle,text:row.kind==='news'?newsSearchText(row.publishedBody):row.kind==='page'&&row.slug==='contact'?parseContactPage(row.publishedBody).body:row.kind==='page'&&row.slug==='about-eli'?eliSearchText(row.publishedBody):row.publishedBody,href,publishedAt:row.publishedAt}};
 }
 if(source==='product'){
  if(!(await visibleSupplyIds(tx,'PRODUCT',[id])).has(id))return null;
  const row=await tx.product.findUnique({where:{id},select:{id:true,storefront:true,publishedAt:true,publishedSlug:true,publishedRevisionId:true,publishedRevision:{select:{definition:true}}}});
  const p=row?projectPublishedProduct(row):null;if(!p||!row?.publishedRevisionId)return null;
  const text=[p.body,p.categoryName,p.brand,p.souvenir?.destinationName,p.souvenir?.maker,p.souvenir?.originStory,...p.specifications.map(field=>`${field.key} ${field.value}`)].filter(Boolean).join(' ');
  return {version:row.publishedRevisionId,guard:{slug:row.publishedSlug},document:{id,kind:p.storefront==='SOUVENIR_SHOP'?'souvenirs':p.storefront==='JEWELI'?'jeweli':'travel-shop',title:p.title,text,href:`${storefrontPaths[p.storefront]}/${encodeURIComponent(p.slug)}`,publishedAt:p.publishedAt}};
 }
 if(source==='gallery'){
  const row=await tx.galleryItem.findFirst({where:{id,gallery:{locale:'fa',entitlementCode:'gallery.public'}},select:{id:true,galleryId:true,title:true,publicPreview:true}});if(!row)return null;
  return {version:row.galleryId,guard:{title:row.title,preview:row.publicPreview},document:{id,kind:'gallery',title:row.title,text:row.publicPreview,href:`/fa/gallery#gallery-${encodeURIComponent(id)}`}};
 }
 if(source==='destination'){
  const row=await tx.destination.findUnique({where:{id},select:{publishedSlug:true,publishedRevisionId:true}});if(!row?.publishedSlug||!row.publishedRevisionId)return null;
  const d=await readPublishedDestination(row.publishedSlug,tx as unknown as PrismaClient);if(!d)return null;
  return {version:row.publishedRevisionId,guard:{slug:row.publishedSlug},document:{id,kind:'destinations',title:d.title,text:[d.introduction,d.body,d.geography.country.name,d.geography.region?.name].filter(Boolean).join(' '),href:d.href,publishedAt:d.publishedAt}};
 }
 const row=await tx.narrative.findUnique({where:{id},include:{publishedRevision:true}});
 if(!row||row.locale!=='fa'||!row.publishedAt||!row.publishedSlug||!row.publishedRevisionId||row.publishedRevision?.state!=='Published')return null;
 const parsed=narrativeInput.safeParse(row.publishedRevision.definition);if(!parsed.success||parsed.data.kind!==row.kind||parsed.data.slug!==row.publishedSlug)return null;
 const p=parsed.data,href=narrativePath(p.kind,p.slug);if(!href)return null;
 if(p.kind==='EXPERIENCE'){
  const parents=await tx.narrative.findMany({where:{id:{in:p.journeyIds},kind:'JOURNEY',locale:'fa',publishedAt:{not:null},publishedSlug:{not:null},publishedRevisionId:{not:null}},include:{publishedRevision:true}});
  if(!parents.some(parent=>{const valid=narrativeInput.safeParse(parent.publishedRevision?.definition);return parent.publishedRevision?.state==='Published'&&valid.success&&valid.data.kind==='JOURNEY'&&valid.data.slug===parent.publishedSlug&&!!narrativePath('JOURNEY',valid.data.slug);} ))return null;
 }
 return {version:row.publishedRevisionId,guard:{slug:row.publishedSlug},parents:p.journeyIds,document:{id,kind:p.kind==='JOURNEY'?'journeys':'experiences',title:p.title,text:p.body,href,publishedAt:row.publishedAt}};
}
/** MUST be called inside the source publication transaction, after pointer updates. */
export async function syncPublicSearchSource(tx:Tx,source:SearchSource,id:string){
 if(!await searchSchemaAvailable(tx)){
  // Old-schema migration fixtures remain runnable; production never silently skips.
  if(process.env.NODE_ENV==='production')throw new Error('PUBLIC_SEARCH_SCHEMA_NOT_READY');return;
 }
 await writeSourceDocument(tx,source,id);
 // A rebuild while a journey is archived removes its ineligible experiences.
 // Restore those published children atomically when that journey is republished.
 if(source==='narrative'){
  const parent=await tx.narrative.findUnique({where:{id},select:{kind:true,publishedRevisionId:true}});
  if(parent?.kind==='JOURNEY'&&parent.publishedRevisionId){
   let after='';for(;;){
    const children=await tx.$queryRaw<{id:string}[]>(Prisma.sql`SELECT n.id FROM "Narrative" n JOIN "NarrativeRevision" r ON r.id=n."publishedRevisionId" AND r."narrativeId"=n.id WHERE n.kind='EXPERIENCE' AND n.id>${after} AND r.definition->'journeyIds' @> ${JSON.stringify([id])}::jsonb ORDER BY n.id LIMIT 50`);
    if(!children.length)break;
    for(const child of children)await writeSourceDocument(tx,'narrative',child.id);
    after=children[children.length-1].id;
   }
  }
 }
}
async function writeSourceDocument(tx:Tx,source:SearchSource,id:string){
 const projected=await sourceDocument(tx,source,id);
 if(!projected){await tx.$executeRaw`DELETE FROM "PublicSearchDocument" WHERE "sourceType"=${source} AND "sourceId"=${id}`;return;}
 const d=projected.document,parents=projected.parents??[],parentSql=parents.length?Prisma.sql`ARRAY[${Prisma.join(parents)}]::text[]`:Prisma.sql`ARRAY[]::text[]`;
 await tx.$executeRaw(Prisma.sql`INSERT INTO "PublicSearchDocument" ("sourceType","sourceId","sourceVersion",kind,title,text,href,"publishedAt","normalizedTitle","normalizedText",guard,"parentIds")
 VALUES (${source},${id},${projected.version},${d.kind},${d.title},${d.text},${d.href},(${d.publishedAt??null}::timestamptz AT TIME ZONE 'UTC'),${normalizeSearch(d.title)},${normalizeSearch(d.text)},${JSON.stringify(projected.guard)}::jsonb,${parentSql})
 ON CONFLICT ("sourceType","sourceId") DO UPDATE SET "sourceVersion"=EXCLUDED."sourceVersion",kind=EXCLUDED.kind,title=EXCLUDED.title,text=EXCLUDED.text,href=EXCLUDED.href,"publishedAt"=EXCLUDED."publishedAt","normalizedTitle"=EXCLUDED."normalizedTitle","normalizedText"=EXCLUDED."normalizedText",guard=EXCLUDED.guard,"parentIds"=EXCLUDED."parentIds","updatedAt"=(CURRENT_TIMESTAMP AT TIME ZONE 'UTC')`);
}
export async function rebuildPublicSearch(client:PrismaClient,options:{scope?:{source:SearchSource;ids:string[]};onProgress?:(batch:{source:SearchSource;visited:number;elapsedMs:number})=>void}={}){
 if(!await searchSchemaAvailable(client))throw new Error('PUBLIC_SEARCH_SCHEMA_NOT_READY');
 const scope=options.scope;
 if(scope){
  if(!['content','product','narrative','destination','gallery'].includes(scope.source)||!Array.isArray(scope.ids)||scope.ids.length<1||scope.ids.length>100||scope.ids.some(id=>typeof id!=='string'||!id||id.length>120))throw new Error('INVALID_SEARCH_REPAIR_SCOPE');
  if(!(await client.$queryRaw<{initialized:boolean}[]>`SELECT EXISTS(SELECT 1 FROM "PublicSearchState" WHERE id='public-fa') AS initialized`)[0].initialized)throw new Error('FULL_SEARCH_REBUILD_REQUIRED');
 }
 const groups:{source:SearchSource;table:string;where:Prisma.Sql}[]=[{source:'content',table:'"Content"',where:Prisma.sql`true`},{source:'product',table:'"Product"',where:Prisma.sql`true`},{source:'narrative',table:'"Narrative"',where:Prisma.sql`kind='JOURNEY'`},{source:'narrative',table:'"Narrative"',where:Prisma.sql`kind='EXPERIENCE'`},{source:'destination',table:'"Destination"',where:Prisma.sql`true`},{source:'gallery',table:'"GalleryItem"',where:Prisma.sql`true`}];
 let visited=0;const started=Date.now();
 for(const group of groups){if(scope&&scope.source!==group.source)continue;let after='';for(;;){const rows=await client.$queryRaw<{id:string}[]>(Prisma.sql`SELECT id FROM ${Prisma.raw(group.table)} WHERE ${group.where} AND id>${after} ${scope?Prisma.sql`AND id IN (${Prisma.join(scope.ids)})`:Prisma.empty} ORDER BY id LIMIT 50`);if(!rows.length)break;
  // One transaction/commit per bounded batch, not one fsync round-trip per row.
  await client.$transaction(async tx=>{await tx.$queryRaw(Prisma.sql`SELECT id FROM ${Prisma.raw(group.table)} WHERE id IN (${Prisma.join(rows.map(r=>r.id))}) ORDER BY id FOR SHARE`);for(const {id} of rows)await writeSourceDocument(tx,group.source,id);},{timeout:30000});
  visited+=rows.length;after=rows[rows.length-1].id;options.onProgress?.({source:group.source,visited,elapsedMs:Date.now()-started});
 }
  await client.$executeRaw(Prisma.sql`DELETE FROM "PublicSearchDocument" d WHERE d."sourceType"=${group.source} ${scope?Prisma.sql`AND d."sourceId" IN (${Prisma.join(scope.ids)})`:Prisma.empty} AND NOT EXISTS (SELECT 1 FROM ${Prisma.raw(group.table)} s WHERE s.id=d."sourceId")`);
 }
 if(!scope)await client.$executeRaw`INSERT INTO "PublicSearchState" (id,"initializedAt") VALUES ('public-fa',(CURRENT_TIMESTAMP AT TIME ZONE 'UTC')) ON CONFLICT(id) DO UPDATE SET "initializedAt"=EXCLUDED."initializedAt"`;
 return {visited,indexed:(await client.$queryRaw<{count:number}[]>`SELECT count(*)::int AS count FROM "PublicSearchDocument"`)[0].count};
}
