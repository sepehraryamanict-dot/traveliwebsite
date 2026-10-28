import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {PartnerService} from '../../src/modules/partners/application/service';

afterAll(()=>db.$disconnect());
const goods={kind:'GOODS',businessName:'کارگاه نمونه',contactName:'مسئول نمونه',contact:'partner@example.test',country:'ایران',province:'یزد',city:'یزد',description:'محصولات محلی',links:['https://example.test'],agreementVersion:'partners-v1',contactPreference:'EMAIL',requestAssessment:true,channels:['SOUVENIR_SHOP'],goods:{title:'سفال',sku:'TEST-VASE',specifications:'دست‌ساز',priceMinor:'10000',currency:'IRR',declaredStock:3,preparationDays:2,shippingTerms:'پست',returnTerms:'پیشنهاد نیازمند بررسی'}};
const key=()=>crypto.randomUUID();
async function fixture(){
 const create=async(role?:string)=>{const id=key();await db.user.create({data:{id,name:'Partner test',email:id+'@example.test',...(role?{roles:{create:{role}}}:{})}});return {userId:id};};
 const owner=await create(),other=await create(),admin=await create('Admin'),superAdmin=await create('Super Admin'),eli=await create();
 const service=new PartnerService(db,{eliUserId:eli.userId});
 const save=()=>service.saveApplication(owner,null,0,goods,key());
 const ready=async()=>{let r=await save();r=await service.submitApplication(owner,r.id,r.version,key());r=await service.startReview(admin,r.id,r.version,'بررسی مدارک',key());return service.markReadyForEli(admin,r.id,r.version,'بررسی اولیه کامل است',key());};
 return {service,owner,other,admin,superAdmin,eli,save,ready};
}

test('one partner per owner, typed revisions, private ownership and atomic redacted audit',async()=>{
 const f=await fixture(),a=await f.save(),b=await f.save();
 expect(a.partnerId).toBe(b.partnerId);
 expect(a).toMatchObject({state:'DRAFT',version:1});
 expect((await f.service.readOwnApplication(f.owner,a.id)).revision.definition).toMatchObject({contact:'partner@example.test'});
 await expect(f.service.readOwnApplication(f.other,a.id)).rejects.toThrow('NOT_FOUND');
 expect((await f.service.listOwnApplications(f.other)).items).toEqual([]);
 expect((await f.service.listOwnApplications(f.owner,{limit:1})).items).toHaveLength(1);
 expect((await db.auditEvent.findMany({where:{resourceId:a.id}})).map(e=>e.metadata)).toEqual([{version:1,action:'SAVE'}]);
 const rows=await db.$queryRaw<{kind:string;goodsId:string|null;serviceId:string|null}[]>`SELECT kind,"goodsId","serviceId" FROM "PartnerSubmissionRevision" WHERE "submissionId"=${a.id}`;
 expect(rows).toEqual([{kind:'GOODS',goodsId:expect.any(String),serviceId:null}]);
});

test('request keys replay the exact result, reject changed payload, and create no duplicate revision',async()=>{
 const f=await fixture(),request=key();
 const first=await f.service.saveApplication(f.owner,null,0,goods,request);
 expect(await f.service.saveApplication(f.owner,null,0,goods,request)).toEqual(first);
 await expect(f.service.saveApplication(f.owner,null,0,{...goods,businessName:'تغییر'},request)).rejects.toThrow('IDEMPOTENCY_CONFLICT');
 const rows=await db.$queryRaw<{count:bigint}[]>`SELECT count(*) FROM "PartnerSubmissionRevision" WHERE "submissionId"=${first.id}`;
 expect(rows[0].count).toBe(1n);
 await f.service.submitApplication(f.owner,first.id,1,key());
 expect(await f.service.saveApplication(f.owner,null,0,goods,request)).toEqual(first);
});

test('reviewed exact revision requires active configured Eli, not Admin or Super Admin',async()=>{
 const f=await fixture();let a=await f.save();
 await expect(f.service.decideApplicationByEli(f.eli,a.id,a.version,'APPROVE','تصویب',key())).rejects.toThrow('INVALID_TRANSITION');
 a=await f.service.submitApplication(f.owner,a.id,a.version,key());
 await expect(f.service.startReview(f.owner,a.id,a.version,'من ادمین هستم',key())).rejects.toThrow('FORBIDDEN');
 a=await f.service.startReview(f.admin,a.id,a.version,'مدارک',key());
 a=await f.service.markReadyForEli(f.admin,a.id,a.version,'کامل',key());
 for(const actor of [f.admin,f.superAdmin])await expect(f.service.decideApplicationByEli(actor,a.id,a.version,'APPROVE','تصویب',key())).rejects.toThrow('ELI_APPROVAL_REQUIRED');
 await expect(new PartnerService(db).decideApplicationByEli(f.eli,a.id,a.version,'APPROVE','تصویب',key())).rejects.toThrow('ELI_APPROVAL_REQUIRED');
 const approved=await f.service.decideApplicationByEli(f.eli,a.id,a.version,'APPROVE','بررسی و تأیید',key());
 expect(approved).toMatchObject({state:'APPROVED',currentRevisionId:a.currentRevisionId});
 const profiles=await db.$queryRaw<{state:string;publishedRevisionId:string|null}[]>`SELECT state,"publishedRevisionId" FROM "PartnerProfile" WHERE id=${a.partnerId}`;
 expect(profiles).toEqual([{state:'APPROVED',publishedRevisionId:null}]);
 const r=await db.$queryRaw<{approvedRevisionId:string|null}[]>`SELECT "approvedRevisionId" FROM "PartnerSubmission" WHERE id=${a.id}`;
 expect(r[0].approvedRevisionId).toBe(a.currentRevisionId);
});

test('correction appends a new typed revision; stale reviews cannot approve the corrected payload',async()=>{
 const f=await fixture();let a=await f.ready();
 // Ready-for-Eli cannot be silently edited; withdrawal is explicit.
 await expect(f.service.saveApplication(f.owner,a.id,a.version,goods,key())).rejects.toThrow('INVALID_TRANSITION');
 a=await f.service.withdrawApplication(f.owner,a.id,a.version,key());expect(a.state).toBe('WITHDRAWN');
 let b=await f.save();b=await f.service.submitApplication(f.owner,b.id,b.version,key());b=await f.service.startReview(f.admin,b.id,b.version,'بررسی',key());
 b=await f.service.requestChanges(f.admin,b.id,b.version,'قیمت را تصحیح کنید',key());
 const old=b.currentRevisionId,version=b.version;
 b=await f.service.saveApplication(f.owner,b.id,b.version,{...goods,goods:{...goods.goods,priceMinor:'20000'}},key());
 expect(b.currentRevisionId).not.toBe(old);expect(b.state).toBe('DRAFT');
 await expect(f.service.decideApplicationByEli(f.eli,b.id,version,'APPROVE','تصویب',key())).rejects.toThrow('CONFLICT');
 expect((await f.service.readOwnApplication(f.owner,b.id)).revisions.map(r=>r.revision)).toEqual([2,1]);
});

test('concurrent decisions have a single winner and no double approval events',async()=>{
 const f=await fixture(),a=await f.ready();
 const results=await Promise.allSettled([f.service.decideApplicationByEli(f.eli,a.id,a.version,'APPROVE','بله',key()),f.service.decideApplicationByEli(f.eli,a.id,a.version,'REJECT','خیر',key())]);
 expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);
 expect(results.filter(r=>r.status==='rejected')).toHaveLength(1);
 const events=await db.$queryRaw<{action:string}[]>`SELECT action FROM "PartnerReviewEvent" WHERE "submissionId"=${a.id} AND action IN ('APPROVE','REJECT')`;
 expect(events).toHaveLength(1);
});

test('deleted owner or deleted Eli cannot act or replay previously authorized requests',async()=>{
 const f=await fixture(),request=key(),a=await f.service.saveApplication(f.owner,null,0,goods,request);
 await db.user.update({where:{id:f.owner.userId},data:{deletedAt:new Date()}});
 await expect(f.service.saveApplication(f.owner,null,0,goods,request)).rejects.toThrow('AUTH_REQUIRED');
 await expect(f.service.readOwnApplication(f.owner,a.id)).rejects.toThrow('AUTH_REQUIRED');
 const g=await fixture(),ready=await g.ready();await db.user.update({where:{id:g.eli.userId},data:{deletedAt:new Date()}});
 await expect(g.service.decideApplicationByEli(g.eli,ready.id,ready.version,'APPROVE','تصویب',key())).rejects.toThrow('AUTH_REQUIRED');
 await db.user.update({where:{id:g.owner.userId},data:{deletedAt:new Date()}});
 await expect(g.service.decideApplicationByEli(g.admin,ready.id,ready.version,'APPROVE','تصویب',key())).rejects.toThrow();
});

test('service subtype persists without a compulsory goods record or granting an assessment badge',async()=>{
 const f=await fixture(),base:Record<string,unknown>={...goods};delete base.goods;
 const a=await f.service.saveApplication(f.owner,null,0,{...base,kind:'SERVICE',channels:['TOURS','STAYS'],service:{title:'اقامت و تور',location:'یزد',description:'خدمت نمونه',licenseInformation:'نیازمند بررسی',inquiryContact:'partner@example.test',capacityInformation:'استعلام'}},key());
 const own=await f.service.readOwnApplication(f.owner,a.id);expect(own.revision.definition).toMatchObject({kind:'SERVICE',requestAssessment:true});
 const rows=await db.$queryRaw<{goodsId:string|null;serviceId:string|null}[]>`SELECT "goodsId","serviceId" FROM "PartnerSubmissionRevision" WHERE id=${a.currentRevisionId}`;
 expect(rows).toEqual([{goodsId:null,serviceId:expect.any(String)}]);
 expect(await db.productEditorial.count({where:{createdById:f.owner.userId}})).toBe(0);
});

test('DB rejects invalid subtype/version, identity mutation and revision/event tampering',async()=>{
 const f=await fixture(),a=await f.save();
 await expect(db.$executeRaw`UPDATE "PartnerSubmission" SET version=0 WHERE id=${a.id}`).rejects.toThrow();
 await expect(db.$executeRaw`UPDATE "PartnerSubmission" SET "partnerId"='missing' WHERE id=${a.id}`).rejects.toThrow();
 await expect(db.$executeRaw`UPDATE "PartnerProfile" SET "ownerId"=${f.other.userId} WHERE id=${a.partnerId}`).rejects.toThrow();
 await expect(db.$executeRaw`UPDATE "PartnerSubmissionRevision" SET "serviceId"=NULL,"goodsId"=NULL WHERE id=${a.currentRevisionId}`).rejects.toThrow();
 await expect(db.$executeRaw`DELETE FROM "PartnerSubmissionRevision" WHERE id=${a.currentRevisionId}`).rejects.toThrow();
 await expect(db.$executeRaw`UPDATE "PartnerReviewEvent" SET reason='forged' WHERE "submissionId"=${a.id}`).rejects.toThrow();
});
