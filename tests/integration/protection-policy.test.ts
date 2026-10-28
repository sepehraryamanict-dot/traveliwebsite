import {afterAll,expect,test,vi} from 'vitest';
import {db} from '../../src/lib/db';
import {ProtectionPolicies} from '../../src/modules/settlements/infrastructure/repository';
import {partnerFixture} from './partner-fixture';
import {key,testProtectionPolicy,protectedSupplier,testAddress} from './protected-fixture';
import {ProtectedOrders} from '../../src/modules/commerce/infrastructure/partner-orders';

afterAll(()=>db.$disconnect());

test('policy needs explicit settings and active Eli approval; retries never create a second revision',async()=>{
 const f=await partnerFixture(),policies=new ProtectionPolicies(db,{eliUserId:f.eli.userId});
 await expect(policies.createDraft(f.owner.userId,'TEST_ONLY',testProtectionPolicy,key())).rejects.toThrow('FORBIDDEN');
 await expect(policies.createDraft(f.admin.userId,'TEST_ONLY',{...testProtectionPolicy,returnWindowMs:undefined},key())).rejects.toThrow();
 const requestKey=key(),draft=await policies.createDraft(f.admin.userId,'TEST_ONLY',testProtectionPolicy,requestKey);
 expect(draft).toMatchObject({state:'DRAFT',version:1});
 expect(await policies.createDraft(f.admin.userId,'TEST_ONLY',testProtectionPolicy,requestKey)).toEqual(draft);
 await expect(policies.createDraft(f.admin.userId,'TEST_ONLY',{...testProtectionPolicy,feeBasisPoints:2000},requestKey)).rejects.toThrow('IDEMPOTENCY_CONFLICT');
 await expect(policies.transition(f.admin.userId,draft.id,1,'APPROVED','بررسی سیاست',key())).rejects.toThrow('ELI_APPROVAL_REQUIRED');
 await expect(policies.transition(f.eli.userId,draft.id,1,'ACTIVE','پرش غیرمجاز',key())).rejects.toThrow('INVALID_TRANSITION');
 const approvalKey=key(),approved=await policies.transition(f.eli.userId,draft.id,1,'APPROVED','مصوب صرفاً در محیط آزمون',approvalKey);
 expect(approved).toMatchObject({state:'APPROVED',version:2});
 expect(await policies.transition(f.eli.userId,draft.id,1,'APPROVED','مصوب صرفاً در محیط آزمون',approvalKey)).toEqual(approved);
 await expect(policies.transition(f.eli.userId,draft.id,1,'ACTIVE','نسخه قدیمی',key())).rejects.toThrow('CONFLICT');
 const activationKey=key();
 expect(await policies.transition(f.eli.userId,draft.id,2,'ACTIVE','آزمون مستقل',activationKey)).toMatchObject({state:'ACTIVE',version:3});
 const events=await db.$queryRaw<{action:string}[]>`SELECT action FROM "ProtectionPolicyEvent" WHERE "policyRevisionId"=${draft.id} ORDER BY version`;
 expect(events.map(e=>e.action)).toEqual(['DRAFT','APPROVED','ACTIVE']);
 await expect(db.$executeRaw`UPDATE "ProtectionPolicyEvent" SET reason='changed' WHERE "policyRevisionId"=${draft.id}`).rejects.toThrow('immutable');
 await expect(db.$executeRaw`UPDATE "ProtectionPolicyRevision" SET definition='{}'::jsonb WHERE id=${draft.id}`).rejects.toThrow('immutable');
 const real=await policies.createDraft(f.eli.userId,'REAL',testProtectionPolicy,key());
 const realApproved=await policies.transition(f.eli.userId,real.id,1,'APPROVED','پیش‌نویس اتصال واقعی، بدون فعال‌سازی',key());
 await expect(policies.transition(f.eli.userId,real.id,realApproved.version,'ACTIVE','بدون ارائه‌دهنده',key())).rejects.toThrow('REAL_PROVIDER_UNAVAILABLE');
 vi.stubEnv('NODE_ENV','production');
 try {
  await expect(policies.createDraft(f.eli.userId,'TEST_ONLY',testProtectionPolicy,key())).rejects.toThrow('TEST_POLICY_FORBIDDEN');
  await expect(policies.transition(f.eli.userId,draft.id,2,'ACTIVE','آزمون مستقل',activationKey)).rejects.toThrow('TEST_POLICY_FORBIDDEN');
 }
 finally {vi.unstubAllEnvs();}
 await db.user.update({where:{id:f.eli.userId},data:{deletedAt:new Date()}});
 await expect(policies.transition(f.eli.userId,draft.id,3,'RETIRED','لغو حساب',key())).rejects.toThrow('AUTH_REQUIRED');
});

test('retiring a policy does not rewrite the financial snapshot of a confirmed order',async()=>{
 const supplier=await protectedSupplier(),f=await partnerFixture(),policies=new ProtectionPolicies(db,{eliUserId:f.eli.userId});
 let policy=await policies.createDraft(f.eli.userId,'TEST_ONLY',testProtectionPolicy,key());
 policy=await policies.transition(f.eli.userId,policy.id,policy.version,'APPROVED','سیاست آزمون',key());
 policy=await policies.transition(f.eli.userId,policy.id,policy.version,'ACTIVE','سیاست آزمون',key());
 const orders=new ProtectedOrders(db),lines=[{productId:supplier.product.id,quantity:1}],review=await orders.review(f.other.userId,lines,policy.id);
 const order=await orders.confirmProtectedOrder(f.other.userId,{lines,quoteDigest:review.digest,shipping:testAddress,requestKey:key()},policy.id);
 await policies.transition(f.eli.userId,policy.id,policy.version,'RETIRED','نسخه بعدی جدا ثبت خواهد شد',key());
 const [receipt]=await db.$queryRaw<{policySnapshot:unknown}[]>`SELECT "policySnapshot" FROM "ProtectedOrder" WHERE "orderId"=${order.id}`;
 expect(receipt.policySnapshot).toEqual(testProtectionPolicy);
 await expect(orders.review(f.other.userId,lines,policy.id)).rejects.toThrow('ACTIVE_POLICY_REQUIRED');
});
