import type {PrismaClient} from '@prisma/client';
import {createHash,randomUUID} from 'node:crypto';
import type {PartnerActor} from '../domain/types';
import {validatePartnerFile,type PartnerFile} from '../domain/evidence';
import {partnerId,requestKeyInput} from '../domain/validation';
import {PartnerRepository} from './repository';
export interface PrivatePartnerEvidenceStore{scope:'TEST_ONLY'|'REAL';put(id:string,bytes:Uint8Array):Promise<void>;read(id:string):Promise<Uint8Array>;remove(id:string):Promise<void>}
export interface PartnerEvidenceScanner{scope:'TEST_ONLY'|'REAL';scan(bytes:Uint8Array,mime:string):Promise<'CLEAN'|'BLOCKED'|'UNAVAILABLE'>}
type Options={eliUserId?:string;store?:PrivatePartnerEvidenceStore;scanner?:PartnerEvidenceScanner};
type Evidence={id:string;submissionId:string;state:string;mime:string;extension:string;size:number;bodyHash:string};
const digest=(bytes:Uint8Array)=>createHash('sha256').update(bytes).digest('hex');
export class PartnerEvidenceRepository {
 private applications:PartnerRepository;
 constructor(private client:PrismaClient,private options:Options={}){this.applications=new PartnerRepository(client,options);}
 private storage(){
  const {store,scanner}=this.options;
  if(!store||!scanner||(process.env.NODE_ENV==='production'&&(store.scope==='TEST_ONLY'||scanner.scope==='TEST_ONLY')))throw new Error('PRIVATE_STORAGE_UNAVAILABLE');
  return {store,scanner};
 }
 async upload(actor:PartnerActor,id:string,file:PartnerFile,requestKey:string):Promise<{id:string;state:string}>{
  requestKeyInput.parse(requestKey);const validated=validatePartnerFile(file),body=new Uint8Array(file.body),bodyHash=digest(body);
  const reserved=await this.applications.withApplication(actor,id,'READER',async(tx,scope)=>{
   if(!scope.profile||['SUSPENDED','ARCHIVED'].includes(scope.profile.state)||['WITHDRAWN','REJECTED'].includes(scope.submission!.state))throw new Error('UNAVAILABLE');
   this.storage();
   const [old]=await tx.$queryRaw<Evidence[]>`SELECT * FROM "PartnerEvidence" WHERE "uploaderId"=${actor.userId} AND "requestKey"=${requestKey}`;
   if(old){if(old.submissionId!==id||old.bodyHash!==bodyHash||old.mime!==validated.mime)throw new Error('IDEMPOTENCY_CONFLICT');if(!['CLEARED','QUARANTINED'].includes(old.state))throw new Error('EVIDENCE_REJECTED');return old;}
   const [count]=await tx.$queryRaw<{count:bigint}[]>`SELECT count(*) FROM "PartnerEvidence" WHERE "submissionId"=${id} AND state IN ('QUARANTINED','CLEARED')`;
   if(count.count>=10n)throw new Error('EVIDENCE_LIMIT');
   const evidenceId=randomUUID();
   const [row]=await tx.$queryRaw<Evidence[]>`INSERT INTO "PartnerEvidence" (id,"submissionId","uploaderId","requestKey",mime,extension,size,"bodyHash") VALUES (${evidenceId},${id},${actor.userId},${requestKey},${validated.mime},${validated.extension},${validated.size},${bodyHash}) RETURNING *`;
   await tx.auditEvent.create({data:{actorId:actor.userId,resourceId:evidenceId,action:'partners.evidence.quarantined',metadata:{submissionId:id,size:validated.size}}});return row;
  });
  if(reserved.state==='CLEARED')return {id:reserved.id,state:'CLEARED'};
  const {store,scanner}=this.storage();
  // External storage/scanning happens outside DB locks. Never serve quarantine.
  try{
  await store.put(reserved.id,body);
  const scan=await scanner.scan(body,validated.mime);
  if(scan!=='CLEAN'){
   await this.applications.withApplication(actor,id,'READER',async tx=>{await tx.$executeRaw`UPDATE "PartnerEvidence" SET state='REJECTED' WHERE id=${reserved.id} AND state IN ('QUARANTINED','CLEARED')`;});
   throw new Error(scan==='BLOCKED'?'EVIDENCE_REJECTED':'SCAN_UNAVAILABLE');
  }
  return await this.applications.withApplication(actor,id,'READER',async tx=>{
   const changed=await tx.$executeRaw`UPDATE "PartnerEvidence" SET state='CLEARED' WHERE id=${reserved.id} AND state='QUARANTINED'`;
   const [current]=await tx.$queryRaw<Evidence[]>`SELECT * FROM "PartnerEvidence" WHERE id=${reserved.id}`;
   if(current?.state!=='CLEARED')throw new Error('UNAVAILABLE');
   if(changed)await tx.auditEvent.create({data:{actorId:actor.userId,resourceId:reserved.id,action:'partners.evidence.cleared',metadata:{submissionId:id}}});
   return {id:reserved.id,state:'CLEARED'};
  });
  }catch(error){
   // A put may finish AFTER account deletion and an earlier purge. Requeue even
   // PURGED metadata before cleanup; a failed remove must remain worker-visible.
   const [previous]=await this.client.$queryRaw<{state:string}[]>`WITH previous AS (SELECT id,state FROM "PartnerEvidence" WHERE id=${reserved.id} FOR UPDATE) UPDATE "PartnerEvidence" e SET state='PURGE_PENDING' FROM previous p WHERE e.id=p.id RETURNING p.state`;
   try{
    await store.remove(reserved.id);
    const terminal=previous&&['PURGE_PENDING','PURGED'].includes(previous.state)?'PURGED':'REJECTED';
    await this.client.$executeRaw`UPDATE "PartnerEvidence" SET state=${terminal} WHERE id=${reserved.id} AND state='PURGE_PENDING'`;
   }catch{/* Durable PURGE_PENDING is retried by the existing bounded worker. */}
   throw error;
  }
 }
 async read(actor:PartnerActor,id:string):Promise<{body:Uint8Array;mime:string;filename:string}>{
  partnerId.parse(id);
  const [identity]=await this.client.$queryRaw<Pick<Evidence,'submissionId'>[]>`SELECT "submissionId" FROM "PartnerEvidence" WHERE id=${id}`;
  if(!identity)throw new Error('NOT_FOUND');
  const authorize=()=>this.applications.withApplication(actor,identity.submissionId,'READER',async tx=>{
   const [row]=await tx.$queryRaw<Evidence[]>`SELECT * FROM "PartnerEvidence" WHERE id=${id}`;
   if(!row||row.state!=='CLEARED')throw new Error('NOT_FOUND');return row;
  });
  const row=await authorize(),{store}=this.storage(),body=await store.read(id);
  if(body.length!==row.size||digest(body)!==row.bodyHash)throw new Error('EVIDENCE_INTEGRITY_FAILED');
  await authorize(); // Revocation/deletion while storage was reading is effective immediately.
  return {body,mime:row.mime,filename:`evidence-${id}.${row.extension}`};
 }
}
export async function evidenceResponse(repo:PartnerEvidenceRepository,actor:PartnerActor,id:string):Promise<Response>{
 const file=await repo.read(actor,id);
 return new Response(new Uint8Array(file.body),{headers:{'content-type':file.mime,'content-disposition':`attachment; filename="${file.filename}"`,'cache-control':'private, no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; sandbox"}});
}
