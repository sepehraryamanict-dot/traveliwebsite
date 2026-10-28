import {Prisma,type PrismaClient} from '@prisma/client';
import {z} from 'zod';
import {db} from '../../../lib/db';
import {placeId,boundedText} from '../domain/validation';
import {publicSupplyPredicate} from '../../partners/infrastructure/visibility';
export const relatedKinds=['stays','souvenirs','journeys','experiences','tours'] as const;
export type RelatedKind=typeof relatedKinds[number];
export type PublicRelatedCard={id:string;title:string;href:string};
export type RelatedGroups=Record<RelatedKind,{items:PublicRelatedCard[];total:number;page:number;pageSize:6}>;
const titleSchema=boundedText(180);
export async function readRelatedCityContent(cityId:string,query:{kind?:RelatedKind;page?:number}={},client:PrismaClient=db):Promise<RelatedGroups>{
 placeId.parse(cityId);if(query.kind)z.enum(relatedKinds).parse(query.kind);const page=z.number().int().min(1).max(10000).parse(query.page??1);
 const groups={} as RelatedGroups;
 for(const kind of relatedKinds){
  const p=query.kind===kind?page:1;let from:Prisma.Sql,conditions:Prisma.Sql,title:Prisma.Sql;
  if(kind==='stays'){from=Prisma.sql`FROM "PublishedStayPlace" p JOIN "Accommodation" s ON s.id=p."sourceId" AND s."publishedRevisionId"=p."revisionId" JOIN "AccommodationRevision" r ON r.id=p."revisionId" AND r."accommodationId"=s.id`;conditions=Prisma.sql`r.state='Published'`;title=Prisma.sql`r.definition->>'title'`;}
  else if(kind==='souvenirs'){from=Prisma.sql`FROM "PublishedSouvenirPlace" p JOIN "Product" s ON s.id=p."sourceId" AND s."publishedRevisionId"=p."revisionId" JOIN "ProductRevision" r ON r.id=p."revisionId" AND r."productId"=s.id`;conditions=Prisma.sql`s.storefront='SOUVENIR_SHOP' AND r.state='Published' ${process.env.NODE_ENV==='production'?Prisma.sql`AND s."seedOnly"=false`:Prisma.empty}`;title=Prisma.sql`r.definition->>'title'`;}
  else if(kind==='tours'){from=Prisma.sql`FROM "PublishedTourPlace" p JOIN "Content" s ON s.id=p."sourceId" AND s."publishedRevision"=p."revisionVersion" JOIN "ContentRevision" r ON r."contentId"=s.id AND r.version=p."revisionVersion"`;conditions=Prisma.sql`s.kind='tours' AND r.state='Published' AND s."publishedTitle" IS NOT NULL AND s."publishedBody" IS NOT NULL`;title=Prisma.sql`s."publishedTitle"`;}
  else{from=Prisma.sql`FROM "PublishedNarrativePlace" p JOIN "Narrative" s ON s.id=p."sourceId" AND s."publishedRevisionId"=p."revisionId" JOIN "NarrativeRevision" r ON r.id=p."revisionId" AND r."narrativeId"=s.id`;conditions=Prisma.sql`s.kind=${kind==='journeys'?'JOURNEY':'EXPERIENCE'}::"NarrativeKind" AND r.state='Published' ${kind==='experiences'?Prisma.sql`AND EXISTS (SELECT 1 FROM jsonb_array_elements_text(r.definition->'journeyIds') jid JOIN "Narrative" parent ON parent.id=jid.value JOIN "NarrativeRevision" pr ON pr.id=parent."publishedRevisionId" AND pr."narrativeId"=parent.id WHERE parent.kind='JOURNEY' AND parent."publishedAt" IS NOT NULL AND parent."publishedSlug" IS NOT NULL AND pr.state='Published')`:Prisma.empty}`;title=Prisma.sql`r.definition->>'title'`;}
  const slug=kind==='tours'?Prisma.sql`s.slug`:Prisma.sql`s."publishedSlug"`;
  if(kind==='stays'||kind==='souvenirs'||kind==='tours')conditions=Prisma.sql`${conditions} AND ${await publicSupplyPredicate(client,kind==='stays'?'STAY':kind==='souvenirs'?'PRODUCT':'TOUR',Prisma.sql`s.id`)}`;
  const where=Prisma.sql`p."placeId"=${cityId} AND s."publishedAt" IS NOT NULL AND ${slug} IS NOT NULL AND ${conditions}`;
  const [count,rows]=await client.$transaction([client.$queryRaw<{total:bigint}[]>(Prisma.sql`SELECT count(*) AS total ${from} WHERE ${where}`),client.$queryRaw<{id:string;slug:string;title:string}[]>(Prisma.sql`SELECT s.id,${slug} AS slug,${title} AS title ${from} WHERE ${where} ORDER BY s."publishedAt" DESC,s.id LIMIT 6 OFFSET ${(p-1)*6}`)],{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
  groups[kind]={items:rows.flatMap(row=>{if(!placeId.safeParse(row.slug).success||!titleSchema.safeParse(row.title).success)return [];return [{id:row.id,title:row.title,href:(kind==='souvenirs'?'/fa/souvenirs/':kind==='stays'?'/fa/stays/':'/fa/'+kind+'/')+row.slug}];}),total:Number(count[0]?.total??0),page:p,pageSize:6};
 }
 return groups;
}
