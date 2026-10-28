import {Prisma,type PrismaClient} from '@prisma/client';
import {editorialId,claimInput,evaluationInput,mediaInput,profileInput,scoreEvaluation,type ProductEditorialView,type PublicEvaluation,type PublicClaim} from '../domain/editorial';
import type {StoredEditorial} from './editorial-repository';
import {projectPublishedProduct} from '../../products/infrastructure/published';

/** Deliberate whitelist: private evidence, actor IDs and draft data never cross this boundary. */
export async function readEditorialProducts(client:PrismaClient,ids:string[],now:Date,eliUserId?:string){
 if(ids.length>24||new Set(ids).size!==ids.length)throw new Error('VALIDATION');ids.forEach(id=>editorialId.parse(id));
 return client.$transaction(async tx=>{
  const products=await tx.product.findMany({where:{id:{in:ids}},include:{publishedRevision:true}});
  const rows=await tx.productEditorial.findMany({where:{productId:{in:ids},publishedRevisionId:{not:null}},include:{publishedRevision:{include:{actor:{select:{deletedAt:true}}}}},orderBy:[{createdAt:'desc'},{id:'asc'}]});
  const result=new Map<string,ProductEditorialView>(),today=now.toISOString().slice(0,10);
  for(const id of ids){const row=products.find(p=>p.id===id),p=row&&projectPublishedProduct(row);
   if(!p||row!.state==='Archived'||!['TRAVEL_SHOP','SOUVENIR_SHOP'].includes(p.storefront)||(process.env.NODE_ENV==='production'&&p.seedOnly)){result.set(id,{status:'unavailable'});continue;}
   const records=rows.filter(r=>r.productId===id).flatMap(r=>r.publishedRevision?.state==='PUBLISHED'?[r.publishedRevision]:[]);
   let evaluation:PublicEvaluation|null=null;
   for(const r of records){if(evaluation||r.actorId!==eliUserId||r.actor.deletedAt)continue;
    try{const d=r.definition as unknown as StoredEditorial;if(d.kind!=='EVALUATION')continue;
     const input=evaluationInput.parse(d.input),profile=profileInput.parse(d.profile.definition),score=scoreEvaluation(profile,input.scores);
     if(profile.categoryId!==p.categoryId||!score.publishable||score.overall===null||input.reviewedDate>today)continue;
     evaluation={id:r.id,profileId:d.profile.profileId,profileVersion:d.profile.version,profile,scores:input.scores.map(s=>({criterionId:s.criterionId,score:s.score,notApplicable:s.notApplicable,criticalResult:s.criticalResult})),overall:score.overall,coverage:score.coverage,summary:input.summary,targetUse:input.targetUse,reviewedDate:input.reviewedDate,approvedAt:r.createdAt.toISOString()};
    }catch{/* Invalid historical data is not a public grant. */}
   }
   const media=[],claims:PublicClaim[]=[];
   for(const r of records){try{const d=r.definition as unknown as StoredEditorial;
    if(d.kind==='MEDIA'){const input=mediaInput.parse(d.input);if(input.publishedDate<=today)media.push({...input,id:r.id});}
    if(d.kind==='CLAIM'&&r.actorId===eliUserId&&!r.actor.deletedAt){const c=claimInput.parse(d.input);
     if(c.issuedDate>today||c.reviewDate<=today||c.expiryDate<=today)continue;
     if(c.type.startsWith('ELI_')&&(!evaluation||c.evaluationRevisionId!==evaluation.id||!scoreEvaluation(evaluation.profile,evaluation.scores).badgeEligible))continue;
     claims.push({id:r.id,type:c.type,scope:c.scope,explanation:c.explanation,issuedDate:c.issuedDate,reviewDate:c.reviewDate,expiryDate:c.expiryDate});
    }
   }catch{/* Fail closed without logging private evidence. */}}
   media.sort((a,b)=>a.sortOrder-b.sortOrder||a.id.localeCompare(b.id));result.set(id,{status:'ready',evaluation,media,claims});
  }
  return result;
 },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
}
