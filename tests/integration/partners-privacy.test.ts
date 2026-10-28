import {afterAll,expect,test,vi} from 'vitest';
import {db} from '../../src/lib/db';
import {partnerFixture,partnerGoodsInput} from './partner-fixture';
import {PartnerEvidenceRepository,evidenceResponse,type PrivatePartnerEvidenceStore,type PartnerEvidenceScanner} from '../../src/modules/partners/infrastructure/attachments';
import {PartnerAssessments} from '../../src/modules/partners/infrastructure/assessments';
import {PartnerUI} from '../../src/modules/partners/infrastructure/ui';
import {processDataRequest,requestData} from '../../src/modules/privacy/service';
import {purgePendingPartnerEvidence} from '../../src/modules/partners/infrastructure/privacy';

afterAll(()=>db.$disconnect());
const key=()=>crypto.randomUUID();
const pdf={name:'license.pdf',mime:'application/pdf',body:new TextEncoder().encode('%PDF-1.7\nprivate evidence')};
function storage(){
 const files=new Map<string,Uint8Array>();
 const store:PrivatePartnerEvidenceStore={scope:'TEST_ONLY',put:async(id,bytes)=>{files.set(id,new Uint8Array(bytes));},read:async id=>{const b=files.get(id);if(!b)throw new Error('NOT_FOUND');return new Uint8Array(b);},remove:async id=>{files.delete(id);}};
 const scanner:PartnerEvidenceScanner={scope:'TEST_ONLY',scan:async()=> 'CLEAN'};
 return {store,scanner,files};
}

test('private documents require configured storage+scanner and never accept public URL fallbacks',async()=>{
 const f=await partnerFixture(),repo=new PartnerEvidenceRepository(db,{eliUserId:f.eli.userId});
 await expect(repo.upload(f.owner,f.application.id,pdf,key())).rejects.toThrow('PRIVATE_STORAGE_UNAVAILABLE');
 const s=storage(),withoutScanner=new PartnerEvidenceRepository(db,{eliUserId:f.eli.userId,store:s.store});
 await expect(withoutScanner.upload(f.owner,f.application.id,pdf,key())).rejects.toThrow('PRIVATE_STORAGE_UNAVAILABLE');
 const simulated=new PartnerEvidenceRepository(db,{eliUserId:f.eli.userId,...s});
 vi.stubEnv('NODE_ENV','production');
 try{await expect(simulated.upload(f.owner,f.application.id,pdf,key())).rejects.toThrow('PRIVATE_STORAGE_UNAVAILABLE');}finally{vi.unstubAllEnvs();}
 expect(s.files.size).toBe(0);
});

test('cleared PDF is owner/staff scoped, tamper checked and delivered no-store/attachment/nosniff',async()=>{
 const f=await partnerFixture(),s=storage(),repo=new PartnerEvidenceRepository(db,{eliUserId:f.eli.userId,...s});
 const request=key(),file=await repo.upload(f.owner,f.application.id,pdf,request);
 expect(await repo.upload(f.owner,f.application.id,pdf,request)).toEqual(file);
 await expect(repo.upload(f.owner,f.application.id,{...pdf,body:new TextEncoder().encode('%PDF-1.7\nchanged')},request)).rejects.toThrow('IDEMPOTENCY_CONFLICT');
 await expect(repo.read(f.other,file.id)).rejects.toThrow('NOT_FOUND');
 await expect(repo.read(f.owner,'guessed-id')).rejects.toThrow('NOT_FOUND');
 const response=await evidenceResponse(repo,f.admin,file.id);
 expect(response.headers.get('cache-control')).toBe('private, no-store');
 expect(response.headers.get('content-disposition')).toContain('attachment;');
 expect(response.headers.get('x-content-type-options')).toBe('nosniff');
 expect(await response.text()).toBe('%PDF-1.7\nprivate evidence');
 const audit=await db.auditEvent.findMany({where:{resourceId:file.id}});
 expect(JSON.stringify(audit)).not.toContain('private evidence');expect(JSON.stringify(audit)).not.toContain('license.pdf');
 s.files.set(file.id,new TextEncoder().encode('%PDF-1.7\nforged'));
 await expect(repo.read(f.owner,file.id)).rejects.toThrow('EVIDENCE_INTEGRITY_FAILED');
});

test('quarantine never becomes cleared on rejected/unavailable scanner, and count is serialized at ten',async()=>{
 const f=await partnerFixture(),s=storage();
 const blocked=new PartnerEvidenceRepository(db,{eliUserId:f.eli.userId,store:s.store,scanner:{scope:'TEST_ONLY',scan:async()=> 'BLOCKED'}});
 await expect(blocked.upload(f.owner,f.application.id,pdf,key())).rejects.toThrow('EVIDENCE_REJECTED');
 const unavailable=new PartnerEvidenceRepository(db,{eliUserId:f.eli.userId,store:s.store,scanner:{scope:'TEST_ONLY',scan:async()=> 'UNAVAILABLE'}});
 await expect(unavailable.upload(f.owner,f.application.id,pdf,key())).rejects.toThrow('SCAN_UNAVAILABLE');
 const repo=new PartnerEvidenceRepository(db,{eliUserId:f.eli.userId,...s});
 for(let i=0;i<9;i++)await repo.upload(f.owner,f.application.id,pdf,key());
 const results=await Promise.allSettled([repo.upload(f.owner,f.application.id,pdf,key()),repo.upload(f.owner,f.application.id,pdf,key())]);
 expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);
 expect(results.filter(r=>r.status==='rejected')).toHaveLength(1);
 const rows=await db.$queryRaw<{count:bigint}[]>`SELECT count(*) FROM "PartnerEvidence" WHERE "submissionId"=${f.application.id} AND state='CLEARED'`;
 expect(rows[0].count).toBe(10n);
});

test('a late blocked scan from a concurrent retry revokes cleared metadata rather than leaving a false usable document',async()=>{
 const f=await partnerFixture(),s=storage(),first=Promise.withResolvers<'CLEAN'>(),second=Promise.withResolvers<'BLOCKED'>(),enteredFirst=Promise.withResolvers<void>(),enteredSecond=Promise.withResolvers<void>();let calls=0;
 const scanner:PartnerEvidenceScanner={scope:'TEST_ONLY',scan:async()=>{calls++;if(calls===1){enteredFirst.resolve();return first.promise;}enteredSecond.resolve();return second.promise;}};
 const repo=new PartnerEvidenceRepository(db,{eliUserId:f.eli.userId,store:s.store,scanner}),request=key();
 const one=repo.upload(f.owner,f.application.id,pdf,request);await enteredFirst.promise;
 const two=repo.upload(f.owner,f.application.id,pdf,request);const rejected=expect(two).rejects.toThrow('EVIDENCE_REJECTED');await enteredSecond.promise;
 first.resolve('CLEAN');const file=await one;second.resolve('BLOCKED');await rejected;
 expect(await db.$queryRaw`SELECT state FROM "PartnerEvidence" WHERE id=${file.id}`).toEqual([{state:'REJECTED'}]);
 await expect(repo.read(f.owner,file.id)).rejects.toThrow('NOT_FOUND');
});

test('assessment is a private request, requires configured instructions and real type-specific receipt',async()=>{
 const f=await partnerFixture(),assess=new PartnerAssessments(db,{eliUserId:f.eli.userId});
 const submitted=await f.service.submitApplication(f.owner,f.application.id,f.application.version,key());
 const r=await assess.request(f.owner,submitted.id,submitted.version,key());
 expect(r).toMatchObject({state:'REQUESTED',kind:'GOODS',version:1});
 expect(await assess.instructions(f.owner,r.id)).toEqual({state:'COORDINATION_REQUIRED'});
 await expect(assess.instructions(f.other,r.id)).rejects.toThrow('NOT_FOUND');
 await expect(assess.move(f.owner,r.id,1,'SAMPLE_RECEIVED','ارسال کرده‌ام',key())).rejects.toThrow('FORBIDDEN');
 const contacted=await assess.move(f.admin,r.id,1,'CONTACT_REQUIRED','هماهنگی لازم است',key());
 await expect(assess.move(f.admin,r.id,contacted.version,'ARRANGED','هماهنگ شد',key())).rejects.toThrow('COORDINATION_REQUIRED');
 const configured=new PartnerAssessments(db,{eliUserId:f.eli.userId,goodsInstructions:{mode:'CONTACT',text:'تماس خصوصی پس از هماهنگی',version:'test-contact-v1'}});
 const arranged=await configured.move(f.admin,r.id,contacted.version,'ARRANGED','توافق هماهنگی',key());
 expect(await configured.instructions(f.owner,r.id)).toEqual({state:'AVAILABLE',instructions:{mode:'CONTACT',text:'تماس خصوصی پس از هماهنگی',version:'test-contact-v1'}});
 const received=await configured.move(f.admin,r.id,arranged.version,'SAMPLE_RECEIVED','دریافت واقعی ثبت شد',key());
 const reviewing=await configured.move(f.admin,r.id,received.version,'UNDER_REVIEW','آغاز بررسی',key());
 await expect(configured.move(f.admin,r.id,reviewing.version,'COMPLETED','اتمام',key())).rejects.toThrow('ELI_APPROVAL_REQUIRED');
 expect((await configured.move(f.eli,r.id,reviewing.version,'COMPLETED','پایان ارزیابی مستقل',key())).state).toBe('COMPLETED');
 expect(await db.productEditorial.count({where:{createdById:{in:[f.owner.userId,f.admin.userId,f.eli.userId]}}})).toBe(0);
});

test('services arrange contact without compulsory postal shipment; owner deletion revokes all private reads and exports own data',async()=>{
 const base:Record<string,unknown>={...partnerGoodsInput};delete base.goods;
 const f=await partnerFixture({...base,kind:'SERVICE',channels:['STAYS'],service:{title:'اقامت',location:'یزد',description:'خدمت',licenseInformation:'بررسی شود',inquiryContact:'private@example.test',capacityInformation:'استعلام'}});
 const s=storage(),files=new PartnerEvidenceRepository(db,{eliUserId:f.eli.userId,...s});
 const file=await files.upload(f.owner,f.application.id,pdf,key());
 const submitted=await f.service.submitApplication(f.owner,f.application.id,f.application.version,key());
 const assess=new PartnerAssessments(db,{eliUserId:f.eli.userId,serviceInstructions:{mode:'CONTACT',text:'هماهنگی تماس خدمت',version:'service-v1'}});
 let r=await assess.request(f.owner,submitted.id,submitted.version,key());r=await assess.move(f.admin,r.id,r.version,'CONTACT_REQUIRED','هماهنگی',key());r=await assess.move(f.admin,r.id,r.version,'ARRANGED','توافق',key());
 await expect(assess.move(f.admin,r.id,r.version,'SAMPLE_RECEIVED','نباید',key())).rejects.toThrow('INVALID_TRANSITION');
 expect((await assess.move(f.admin,r.id,r.version,'EXPERIENCE_CONFIRMED','تجربه تأیید شد',key())).state).toBe('EXPERIENCE_CONFIRMED');
 const exp=await requestData(f.owner.userId,'EXPORT');await processDataRequest(exp.id);
 const exported=(await db.dataRequest.findUniqueOrThrow({where:{id:exp.id}})).result;
 expect(exported).toHaveProperty('partners');expect(JSON.stringify(exported)).toContain('private@example.test');
 const del=await requestData(f.owner.userId,'DELETE');await processDataRequest(del.id);
 await expect(files.read(f.owner,file.id)).rejects.toThrow('AUTH_REQUIRED');
 await expect(files.read(f.admin,file.id)).rejects.toThrow();
 const rows=await db.$queryRaw<{definition:unknown}[]>`SELECT definition FROM "PartnerSubmissionRevision" WHERE "submissionId"=${submitted.id}`;
 expect(rows[0].definition).toEqual({kind:'SERVICE',redacted:true});
 const evidence=await db.$queryRaw<{state:string}[]>`SELECT state FROM "PartnerEvidence" WHERE id=${file.id}`;
 expect(evidence).toEqual([{state:'PURGE_PENDING'}]);
 expect(s.files.has(file.id)).toBe(true);
 await expect(purgePendingPartnerEvidence(db,{...s.store,remove:async()=>{throw new Error('PRIVATE_STORE_OFFLINE');}},100)).rejects.toThrow('PRIVATE_STORE_OFFLINE');
 expect(await db.$queryRaw`SELECT state FROM "PartnerEvidence" WHERE id=${file.id}`).toEqual([{state:'PURGE_PENDING'}]);
 expect((await purgePendingPartnerEvidence(db,s.store,100)).purged).toBeGreaterThanOrEqual(1);
 expect(s.files.has(file.id)).toBe(false);
 expect(await db.$queryRaw`SELECT state FROM "PartnerEvidence" WHERE id=${file.id}`).toEqual([{state:'PURGED'}]);
});

test.each([false,true])('a delayed retry cannot recreate purged private bytes after deletion (cleanup fails: %s)',async(failCleanup)=>{
 const f=await partnerFixture(),s=storage(),entered=Promise.withResolvers<void>(),release=Promise.withResolvers<void>();let puts=0;
 const store:PrivatePartnerEvidenceStore={...s.store,put:async(id,bytes)=>{if(++puts===2)entered.resolve();await release.promise;await s.store.put(id,bytes);},remove:async id=>{if(failCleanup&&s.files.has(id))throw new Error('PRIVATE_STORE_OFFLINE');await s.store.remove(id);}};
 const repo=new PartnerEvidenceRepository(db,{eliUserId:f.eli.userId,store,scanner:s.scanner}),request=key();
 const one=repo.upload(f.owner,f.application.id,pdf,request).catch(error=>error);
 const two=repo.upload(f.owner,f.application.id,pdf,request).catch(error=>error);
 await entered.promise;
 const del=await requestData(f.owner.userId,'DELETE');await processDataRequest(del.id);
 await purgePendingPartnerEvidence(db,store,100);
 const [file]=await db.$queryRaw<{id:string;state:string}[]>`SELECT id,state FROM "PartnerEvidence" WHERE "submissionId"=${f.application.id}`;
 expect(file.state).toBe('PURGED');release.resolve();
 for(const result of await Promise.all([one,two]))expect(result).toBeInstanceOf(Error);
 if(failCleanup)expect(await db.$queryRaw`SELECT state FROM "PartnerEvidence" WHERE id=${file.id}`).toEqual([{state:'PURGE_PENDING'}]);
 else expect(s.files.has(file.id)).toBe(false);
 await purgePendingPartnerEvidence(db,s.store,100);
 expect(s.files.has(file.id)).toBe(false);
 expect(await db.$queryRaw`SELECT state FROM "PartnerEvidence" WHERE id=${file.id}`).toEqual([{state:'PURGED'}]);
});

test.each(['CANCELED','DECLINED','SUSPENDED'] as const)('account DTO withholds assessment instructions after %s',async(state)=>{
 const f=await partnerFixture(),ui=new PartnerUI(db,{eliUserId:f.eli.userId});
 const a=await f.service.submitApplication(f.owner,f.application.id,1,key());
 const assess=new PartnerAssessments(db,{eliUserId:f.eli.userId,goodsInstructions:{mode:'POSTAL',text:'PRIVATE_POSTAL_ADDRESS',version:'test-only'}});
 let r=await assess.request(f.owner,a.id,a.version,key());
 r=await assess.move(f.admin,r.id,r.version,'CONTACT_REQUIRED','هماهنگی',key());
 r=await assess.move(f.admin,r.id,r.version,'ARRANGED','توافق',key());
 expect((await ui.detail(f.owner,a.id)).assessments[0].instructions).toMatchObject({text:'PRIVATE_POSTAL_ADDRESS'});
 if(state==='SUSPENDED')await db.partnerProfile.update({where:{id:a.partnerId},data:{state:'SUSPENDED'}});
 else await assess.move(state==='CANCELED'?f.owner:f.admin,r.id,r.version,state,'پایان هماهنگی',key());
 const detail=await ui.detail(f.owner,a.id);
 expect(detail.assessments[0].instructions).toBeNull();
 expect(JSON.stringify(detail.assessments)).not.toContain('PRIVATE_POSTAL_ADDRESS');
});
