import {Prisma,type PrismaClient} from '@prisma/client';
import {db} from '../../../lib/db';
import {PartnerRepository} from './repository';
import {PartnerPublication} from './publication';
import {PartnerAssessments} from './assessments';
import {PartnerEvidenceRepository} from './attachments';
import {assertPartnerPermission} from '../domain/authorization';
import {partnerId,expectedVersionInput,requestKeyInput,applicationPage} from '../domain/validation';
import {readApplicationForm,formValues,type PartnerFormState} from '../application/form-state';
import type {PartnerActor} from '../domain/types';
import {canReadAssessmentInstructions,type AssessmentState} from '../domain/evidence';
import {z} from 'zod';
export type SupplyRow={id:string;targetId:string;candidate:unknown;version:number;state:string;currentRevisionId:string;publishedRevisionId:string|null;kind:'PRODUCT'|'TOUR'|'STAY';partnerId:string;productRevisionId:string|null;contentRevisionId:string|null;accommodationRevisionId:string|null};
export class PartnerUI{
 private applications:PartnerRepository;
 constructor(private client:PrismaClient,private options:{eliUserId?:string}={}){this.applications=new PartnerRepository(client,options);}
 async ready(){const [r]=await this.client.$queryRaw<{ready:boolean}[]>`SELECT to_regclass('"PartnerLiveSupply"') IS NOT NULL AS ready`;return r.ready;}
 async authorize(actor:PartnerActor){const u=await this.client.user.findUnique({where:{id:actor.userId},include:{roles:true}});assertPartnerPermission(u,'STAFF','',this.options.eliUserId);return {isEli:actor.userId===this.options.eliUserId,eliConfigured:!!this.options.eliUserId};}
 async queue(actor:PartnerActor,page:number){await this.authorize(actor);const p=applicationPage.parse({page});const where={partner:{owner:{deletedAt:null}},state:{not:'DRAFT'}};return {items:await this.client.partnerSubmission.findMany({where,orderBy:[{updatedAt:'desc'},{id:'asc'}],take:p.limit,skip:(p.page-1)*p.limit,select:{id:true,state:true,kind:true,version:true,currentRevision:{select:{definition:true}}}}),total:await this.client.partnerSubmission.count({where}),...p};}
 async detail(actor:PartnerActor,id:string){return this.applications.withApplication(actor,id,'READER',async(tx,scope)=>{
  const evidence=await tx.$queryRaw<{id:string;state:string;mime:string;size:number}[]>`SELECT id,state,mime,size FROM "PartnerEvidence" WHERE "submissionId"=${id} ORDER BY "createdAt" LIMIT 10`;
  const assessments=await tx.$queryRaw<{id:string;state:AssessmentState;kind:'GOODS'|'SERVICE';version:number;instructions:unknown}[]>`SELECT id,state,kind,version,instructions FROM "PartnerAssessmentRequest" WHERE "submissionId"=${id} ORDER BY "createdAt" DESC LIMIT 24`;
  const events=await tx.partnerReviewEvent.findMany({where:{submissionId:id},orderBy:{version:'desc'},take:100,select:{id:true,version:true,action:true,state:true,reason:true,createdAt:true}});
  const profileRevision=scope.profile?await tx.partnerProfileRevision.findFirst({where:{partnerId:scope.profile.id},orderBy:{version:'desc'}}):null;
  return {application:scope.submission!,profile:scope.profile!,profileRevision,evidence,assessments:assessments.map(r=>({...r,instructions:canReadAssessmentInstructions(scope.profile?.state,r.state)?r.instructions:null})),events};
 });}
 async supply(actor:PartnerActor,partner:string,page=1){
  await this.authorize(actor);partnerId.parse(partner);applicationPage.parse({page});
  return this.client.$queryRaw<SupplyRow[]>`SELECT l.id,COALESCE(l."productId",l."contentId",l."accommodationId") AS "targetId",COALESCE(pr.definition,ar.definition,jsonb_build_object('title',cr.title,'body',cr.body,'tourDefinition',cr."tourDefinition")) AS candidate,l.version,l.state,l."currentRevisionId",l."publishedRevisionId",l.kind,r."partnerId",r."productRevisionId",r."contentRevisionId",r."accommodationRevisionId" FROM "PartnerListing" l JOIN "PartnerListingRevision" r ON r.id=l."currentRevisionId" LEFT JOIN "ProductRevision" pr ON pr.id=r."productRevisionId" LEFT JOIN "ContentRevision" cr ON cr.id=r."contentRevisionId" LEFT JOIN "AccommodationRevision" ar ON ar.id=r."accommodationRevisionId" WHERE r."partnerId"=${partner} ORDER BY l."updatedAt" DESC,l.id ASC LIMIT 100 OFFSET ${(page-1)*100}`;
 }
 async targets(actor:PartnerActor,query:{page?:number;search?:string;exact?:{kind:SupplyRow['kind'];id:string}[]}={}){
  await this.authorize(actor);
  const q=z.object({page:z.number().int().min(1).max(100000).default(1),search:z.string().trim().max(180).default(''),exact:z.array(z.object({kind:z.enum(['PRODUCT','TOUR','STAY']),id:partnerId}).strict()).max(100).optional()}).strict().parse(query);
  const pattern='%'+q.search.replace(/[\\%_]/g,'\\$&')+'%';
  const where=q.exact?(q.exact.length?Prisma.sql`(${Prisma.join(q.exact.map(t=>Prisma.sql`(kind=${t.kind} AND id=${t.id})`),' OR ')})`:Prisma.sql`false`):Prisma.sql`(title ILIKE ${pattern} OR id ILIKE ${pattern})`;
  return this.client.$queryRaw<{kind:'PRODUCT'|'TOUR'|'STAY';id:string;revisionId:string;title:string}[]>(Prisma.sql`SELECT * FROM ((SELECT 'PRODUCT' AS kind,p.id,r.id AS "revisionId",p.title FROM "Product" p JOIN "ProductRevision" r ON r."productId"=p.id AND r.version=p.version WHERE p.state IN ('Approved','Published')) UNION ALL (SELECT 'TOUR' AS kind,c.id,r.id AS "revisionId",c.title FROM "Content" c JOIN "ContentRevision" r ON r."contentId"=c.id AND r.version=c.version WHERE c.kind='tours' AND c.state IN ('Approved','Published') AND c.locale='fa') UNION ALL (SELECT 'STAY' AS kind,a.id,r.id AS "revisionId",r.definition->>'title' AS title FROM "Accommodation" a JOIN "AccommodationRevision" r ON r."accommodationId"=a.id AND r.version=a.version WHERE a.state IN ('Approved','Published'))) choices WHERE ${where} ORDER BY kind,id LIMIT 100 OFFSET ${(q.page-1)*100}`);
 }
}
const intentInput=z.enum(['save','submit','withdraw','start','changes','ready','approve','reject','assessment','assessmentMove','upload','profilePublish','prepare','listingApprove','listingPublish','listingRevoke','suspend']);
type Options={client?:PrismaClient;eliUserId?:string};
export async function runPartnerCommand(actor:PartnerActor,data:FormData,options:Options={}):Promise<PartnerFormState>{
 const client=options.client??db,repo=new PartnerRepository(client,options),publication=new PartnerPublication(client,options),assessments=new PartnerAssessments(client,options);
 const intent=intentInput.parse(data.get('intent')),key=requestKeyInput.parse(data.get('requestKey')),version=expectedVersionInput.parse(Number(data.get('version'))),id=String(data.get('id')??'');
 if(intent!=='save')partnerId.parse(id);
 // Durable per-account throttling, including failed operations. No private payload is logged.
 await client.$transaction(async tx=>{await tx.$queryRaw`SELECT id FROM users WHERE id=${actor.userId} FOR NO KEY UPDATE`;const u=await tx.user.findUnique({where:{id:actor.userId}});if(!u||u.deletedAt)throw new Error('AUTH_REQUIRED');const count=await tx.auditEvent.count({where:{actorId:actor.userId,action:'partners.form.attempt',createdAt:{gte:new Date(Date.now()-60000)}}});if(count>=30)throw new Error('RATE_LIMITED');await tx.auditEvent.create({data:{actorId:actor.userId,action:'partners.form.attempt'}});});
 const reason=String(data.get('reason')??'');let result:{id?:string;version?:number}={};
 switch(intent){
  case 'save':result=await repo.saveApplication(actor,id||null,version,readApplicationForm(data),key);break;
  case 'submit':result=await repo.submitApplication(actor,id,version,key);break;
  case 'withdraw':result=await repo.withdrawApplication(actor,id,version,key);break;
  case 'start':result=await repo.startReview(actor,id,version,reason,key);break;
  case 'changes':result=await repo.requestChanges(actor,id,version,reason,key);break;
  case 'ready':result=await repo.markReadyForEli(actor,id,version,reason,key);break;
  case 'approve':case 'reject':result=await repo.decideApplicationByEli(actor,id,version,intent==='approve'?'APPROVE':'REJECT',reason,key);break;
  case 'assessment':await assessments.request(actor,id,version,key);break;
  case 'assessmentMove':await assessments.move(actor,id,version,z.enum(['CONTACT_REQUIRED','ARRANGED','SAMPLE_RECEIVED','EXPERIENCE_CONFIRMED','UNDER_REVIEW','COMPLETED','DECLINED','CANCELED']).parse(data.get('next')),reason,key);break;
  case 'upload':{const file=data.get('file');if(!(file instanceof File)||file.size>10*1024*1024)throw new Error('INVALID_FILE');await new PartnerEvidenceRepository(client,options).upload(actor,id,{name:file.name,mime:file.type,body:new Uint8Array(await file.arrayBuffer())},key);break;}
  case 'profilePublish':await publication.publishProfile(actor,id,String(data.get('revisionId')),version,key);break;
  case 'prepare':{const target=z.object({kind:z.enum(['PRODUCT','TOUR','STAY']),id:partnerId,revisionId:partnerId}).strict().parse(JSON.parse(String(data.get('targetChoice'))));await publication.prepareListing(actor,id,target,version,key);break;}
  case 'listingApprove':{const raw=String(data.get('expiresAt')??'');if(raw&&!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(raw))throw new Error('INVALID_INPUT');await publication.approveListingByEli(actor,id,String(data.get('revisionId')),version,reason,key,raw?new Date(raw):null);break;}
  case 'listingPublish':await publication.publishApprovedListing(actor,id,version,key);break;
  case 'listingRevoke':await publication.revokeListingApproval(actor,id,version,reason,key);break;
  case 'suspend':await publication.suspendPartner(actor,id,version,reason,key);break;
 }
 return {status:'success',message:intent==='save'?'پیش‌نویس خصوصی ذخیره شد؛ برای بررسی آن را ارسال کنید.':'عملیات ثبت شد؛ وضعیت تازه را بررسی کنید.',...result,...(intent==='save'?{values:formValues(data)}:{}),requestKey:crypto.randomUUID()};
}
