import type {PrismaClient} from '@prisma/client';
import {createHash,randomUUID} from 'node:crypto';
import {z} from 'zod';
import type {PartnerActor} from '../domain/types';
import {applicationInput,expectedVersionInput,partnerId,requestKeyInput,reviewReason} from '../domain/validation';
import {assessmentTransition,type AssessmentState} from '../domain/evidence';
import {PartnerRepository} from './repository';
type Instructions={mode:'CONTACT'|'POSTAL';text:string;version:string};
type Assessment={id:string;submissionId:string;revisionId:string;state:AssessmentState;kind:'GOODS'|'SERVICE';version:number;instructions:Instructions|null};
const instructionsInput=z.object({mode:z.enum(['CONTACT','POSTAL']),text:z.string().trim().min(1).max(4000),version:z.string().trim().min(1).max(120)}).strict();
const response=(r:Assessment)=>({id:r.id,state:r.state,kind:r.kind,version:r.version});
const hash=(values:unknown[])=>createHash('sha256').update(JSON.stringify(values)).digest('hex');
export class PartnerAssessments {
 private applications:PartnerRepository;
 constructor(private client:PrismaClient,private options:{eliUserId?:string;goodsInstructions?:Instructions;serviceInstructions?:Instructions}={}){this.applications=new PartnerRepository(client,options);}
 async request(actor:PartnerActor,id:string,version:number,key:string){
  expectedVersionInput.parse(version);requestKeyInput.parse(key);
  const payloadHash=hash(['assessment.request',id,version]);
  return this.applications.withApplication(actor,id,'OWNER',async(tx,{submission,profile})=>{
   if(!profile||['SUSPENDED','ARCHIVED'].includes(profile.state))throw new Error('UNAVAILABLE');
   const prior=await tx.partnerCommand.findUnique({where:{actorId_requestKey:{actorId:actor.userId,requestKey:key}}});
   if(prior){if(prior.payloadHash!==payloadHash)throw new Error('IDEMPOTENCY_CONFLICT');return prior.result as unknown as ReturnType<typeof response>;}
   if(submission!.version!==version)throw new Error('CONFLICT');
   if(!['SUBMITTED','IN_REVIEW','READY_FOR_ELI','APPROVED'].includes(submission!.state)||!applicationInput.parse(submission!.currentRevision!.definition).requestAssessment)throw new Error('INVALID_TRANSITION');
   const [existing]=await tx.$queryRaw<Assessment[]>`SELECT * FROM "PartnerAssessmentRequest" WHERE "revisionId"=${submission!.currentRevisionId}`;
   const idNew=randomUUID();
   const r=existing??(await tx.$queryRaw<Assessment[]>`INSERT INTO "PartnerAssessmentRequest" (id,"submissionId","revisionId",kind,"createdById") VALUES (${idNew},${id},${submission!.currentRevisionId},${submission!.kind},${actor.userId}) RETURNING *`)[0];
   if(!existing)await tx.$executeRaw`INSERT INTO "PartnerAssessmentEvent" (id,"requestId",version,state,"actorId") VALUES (${randomUUID()},${r.id},1,'REQUESTED',${actor.userId})`;
   const result=response(r);
   await tx.partnerCommand.create({data:{actorId:actor.userId,requestKey:key,payloadHash,submissionId:id,result}});
   await tx.auditEvent.create({data:{actorId:actor.userId,resourceId:r.id,action:'partners.assessment.requested',metadata:{version:r.version}}});return result;
  });
 }
 private async identity(id:string){partnerId.parse(id);const [r]=await this.client.$queryRaw<Assessment[]>`SELECT * FROM "PartnerAssessmentRequest" WHERE id=${id}`;if(!r)throw new Error('NOT_FOUND');return r;}
 async move(actor:PartnerActor,id:string,version:number,state:AssessmentState,reason:string,key:string){
  expectedVersionInput.parse(version);requestKeyInput.parse(key);reason=reviewReason.parse(reason);
  const identity=await this.identity(id),payloadHash=hash(['assessment.move',id,version,state,reason]);
  return this.applications.withApplication(actor,identity.submissionId,state==='CANCELED'?'OWNER':state==='COMPLETED'?'ELI':'STAFF',async(tx,{profile})=>{
   if(!profile||['SUSPENDED','ARCHIVED'].includes(profile.state))throw new Error('UNAVAILABLE');
   const prior=await tx.partnerCommand.findUnique({where:{actorId_requestKey:{actorId:actor.userId,requestKey:key}}});
   if(prior){if(prior.payloadHash!==payloadHash)throw new Error('IDEMPOTENCY_CONFLICT');return prior.result as unknown as ReturnType<typeof response>;}
   const [r]=await tx.$queryRaw<Assessment[]>`SELECT * FROM "PartnerAssessmentRequest" WHERE id=${id} FOR UPDATE`;
   if(r.version!==version)throw new Error('CONFLICT');assessmentTransition(r.state,state,r.kind);
   let instructions=r.instructions;
   if(state==='ARRANGED'){
    const configured=r.kind==='GOODS'?this.options.goodsInstructions:this.options.serviceInstructions;
    if(!configured)throw new Error('COORDINATION_REQUIRED');instructions=instructionsInput.parse(configured);
    if(r.kind==='SERVICE'&&instructions.mode!=='CONTACT')throw new Error('COORDINATION_REQUIRED');
   }
   const serialized=instructions?JSON.stringify(instructions):null;
   const [updated]=await tx.$queryRaw<Assessment[]>`UPDATE "PartnerAssessmentRequest" SET state=${state},version=version+1,instructions=${serialized}::jsonb,"updatedAt"=CURRENT_TIMESTAMP WHERE id=${id} RETURNING *`;
   await tx.$executeRaw`INSERT INTO "PartnerAssessmentEvent" (id,"requestId",version,state,reason,"actorId") VALUES (${randomUUID()},${id},${updated.version},${state},${reason},${actor.userId})`;
   const result=response(updated);await tx.partnerCommand.create({data:{actorId:actor.userId,requestKey:key,payloadHash,submissionId:r.submissionId,result}});
   await tx.auditEvent.create({data:{actorId:actor.userId,resourceId:id,action:'partners.assessment.transition',metadata:{state,version:updated.version}}});return result;
  });
 }
 async instructions(actor:PartnerActor,id:string):Promise<unknown>{
  const identity=await this.identity(id);
  return this.applications.withApplication(actor,identity.submissionId,'READER',async(tx,{profile})=>{
   const [r]=await tx.$queryRaw<Assessment[]>`SELECT * FROM "PartnerAssessmentRequest" WHERE id=${id}`;
   if(!profile||['SUSPENDED','ARCHIVED'].includes(profile.state))throw new Error('UNAVAILABLE');
   if(!['ARRANGED','SAMPLE_RECEIVED','EXPERIENCE_CONFIRMED','UNDER_REVIEW','COMPLETED'].includes(r.state)||!r.instructions)return {state:'COORDINATION_REQUIRED'};
   return {state:'AVAILABLE',instructions:instructionsInput.parse(r.instructions)};
  });
 }
}
