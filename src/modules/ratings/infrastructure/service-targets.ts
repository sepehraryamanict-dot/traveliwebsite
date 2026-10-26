import {Prisma} from '@prisma/client';
import {z} from 'zod';
import type {ServiceTarget} from '../domain/service-types';
import {accommodationSchema,staySlug} from '../../accommodations/domain/validation';
import {narrativeInput} from '../../narrative/domain/validation';
import {narrativePath} from '../../narrative/domain/types';
import {tourPublicationSchema} from '../../tours/domain/validation';
import {visibleSupplyIds} from '../../partners/infrastructure/visibility';
export const serviceTargetInput=z.object({kind:z.enum(['STAY','TOUR','EXPERIENCE']),id:z.string().min(1).max(120)}).strict();
type Tx=Prisma.TransactionClient;
function publishedNarrative(row:{kind:string;locale:string;publishedAt:Date|null;publishedSlug:string|null;publishedRevisionId:string|null;publishedRevision:{state:string;definition:Prisma.JsonValue}|null}|null){
 if(!row||row.locale!=='fa'||!row.publishedAt||!row.publishedSlug||!row.publishedRevisionId||row.publishedRevision?.state!=='Published')return null;
 const parsed=narrativeInput.safeParse(row.publishedRevision.definition);
 return parsed.success&&parsed.data.kind===row.kind&&parsed.data.slug===row.publishedSlug&&narrativePath(row.kind,row.publishedSlug)?parsed.data:null;
}
export async function readServiceTarget(tx:Tx,target:ServiceTarget,{lock}:{lock:boolean}){
 serviceTargetInput.parse(target);
 if(target.kind==='STAY'){
  if(lock)await tx.$queryRaw`SELECT id FROM "Accommodation" WHERE id=${target.id} FOR SHARE`;
  if(!(await visibleSupplyIds(tx,'STAY',[target.id])).has(target.id))return null;
  const row=await tx.accommodation.findUnique({where:{id:target.id},include:{publishedRevision:true}});
  if(!row?.publishedAt||!row.publishedSlug||!row.publishedRevisionId||row.publishedRevision?.state!=='Published')return null;
  const parsed=accommodationSchema.safeParse(row.publishedRevision.definition);
  return parsed.success&&parsed.data.slug===row.publishedSlug&&staySlug.safeParse(row.publishedSlug).success?{title:parsed.data.title,href:`/fa/stays/${row.publishedSlug}`}:null;
 }
 if(target.kind==='TOUR'){
  if(lock)await tx.$queryRaw`SELECT id FROM "Content" WHERE id=${target.id} FOR SHARE`;
  if(!(await visibleSupplyIds(tx,'TOUR',[target.id])).has(target.id))return null;
  const row=await tx.content.findUnique({where:{id:target.id}});
  if(!row||row.kind!=='tours'||row.locale!=='fa'||!row.publishedAt||row.publishedTitle===null||row.publishedBody===null||row.publishedRevision===null||!/^[a-z0-9-]{1,120}$/.test(row.slug))return null;
  if(row.publishedTour!==null&&!tourPublicationSchema.safeParse(row.publishedTour).success)return null;
  return {title:row.publishedTitle,href:`/fa/tours/${row.slug}`};
 }
 let row=await tx.narrative.findUnique({where:{id:target.id},include:{publishedRevision:true}});
 let parsed=publishedNarrative(row);if(!parsed||parsed.kind!=='EXPERIENCE')return null;
 const parents=[...parsed.journeyIds].sort(),revisionId=row!.publishedRevisionId;
 if(lock){
  // Match the existing narrative writer: parents first, then the experience.
  await tx.$queryRaw(Prisma.sql`SELECT id FROM "Narrative" WHERE id IN (${Prisma.join(parents)}) ORDER BY id FOR SHARE`);
  await tx.$queryRaw`SELECT id FROM "Narrative" WHERE id=${target.id} FOR SHARE`;
  row=await tx.narrative.findUnique({where:{id:target.id},include:{publishedRevision:true}});parsed=publishedNarrative(row);
  if(!parsed||parsed.kind!=='EXPERIENCE')return null;
  if(row!.publishedRevisionId!==revisionId||JSON.stringify([...parsed.journeyIds].sort())!==JSON.stringify(parents))throw new Error('CONFLICT');
 }
 const parentRows=await tx.narrative.findMany({where:{id:{in:parents},kind:'JOURNEY'},include:{publishedRevision:true}});
 if(!parentRows.some(parent=>publishedNarrative(parent)?.kind==='JOURNEY'))return null;
 return {title:parsed.title,href:narrativePath('EXPERIENCE',parsed.slug)!};
}
