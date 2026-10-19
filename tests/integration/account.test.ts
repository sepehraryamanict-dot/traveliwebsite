import {afterAll,expect,test} from 'vitest';import {randomUUID} from 'node:crypto';import {db} from '../../src/lib/db';
import {AccountRepository} from '../../src/modules/account/repository';import {assignPublic} from '../../src/modules/membership/infrastructure';import {PhysicalCheckoutRepository} from '../../src/modules/commerce/infrastructure/checkout';import {localCommercePolicy} from '../../src/modules/commerce/domain/checkout';import {requestData,processDataRequest} from '../../src/modules/privacy/service';
const now=new Date('2026-10-15T10:00:00Z'),accounts=new AccountRepository(db,()=>now);afterAll(()=>db.$disconnect());
async function user(){const id=`account-${randomUUID()}`;const user=await db.user.create({data:{id,name:'نام اولیه',email:`${id}@example.test`}});await assignPublic(db,id);return user;}
test('fresh account summary is owner-scoped and absent owners have no account',async()=>{
 const owner=await user(),other=await user();const result=await accounts.read(owner.id);expect(result).toMatchObject({profile:{id:owner.id,name:owner.name,email:owner.email},counts:{physicalOrders:0,photoOrders:0,activeLicenses:0}});expect(JSON.stringify(result)).not.toContain(other.email);expect(JSON.stringify(result)).not.toContain('password');await expect(accounts.read('missing-owner')).rejects.toThrow('AUTH_REQUIRED');
});
test('profile update permits only a bounded name and records an audit without private field values',async()=>{
 const owner=await user(),other=await user();await expect(accounts.update(owner.id,{name:'نام جدید',userId:other.id})).rejects.toThrow();await expect(accounts.update(owner.id,{name:'نام جدید',email:'forged@example.test'})).rejects.toThrow();await expect(accounts.update(owner.id,{name:' '.repeat(10)})).rejects.toThrow();
 const profile=await accounts.update(owner.id,{name:'  نام جدید مسافر  '});expect(profile.name).toBe('نام جدید مسافر');expect((await db.user.findUniqueOrThrow({where:{id:owner.id}})).email).toBe(owner.email);expect((await db.user.findUniqueOrThrow({where:{id:other.id}})).name).toBe(other.name);const audit=await db.auditEvent.findFirstOrThrow({where:{actorId:owner.id,action:'account.profile.updated'}});expect(audit.resourceId).toBe(owner.id);expect(JSON.stringify(audit.metadata)).not.toContain('نام جدید');
});
test('expired and elapsed-grace membership cannot appear active or borrow another owners grant',async()=>{
 const owner=await user(),other=await user();const vip=await db.subscription.create({data:{userId:owner.id,planVersionId:'vip-v1',status:'ACTIVE',expiresAt:new Date(now.getTime()-1),grants:{create:{userId:owner.id,entitlementCode:'gallery.vip'}}}});
 const foreign=await db.subscription.create({data:{userId:other.id,planVersionId:'vip-v1',status:'ACTIVE',expiresAt:new Date(now.getTime()+86400000),grants:{create:{userId:owner.id,entitlementCode:'gallery.vip'}}}});void foreign;
 expect((await accounts.read(owner.id)).entitlements).not.toContain('gallery.vip');await db.subscription.update({where:{id:vip.id},data:{status:'PAST_DUE',graceUntil:new Date(now.getTime()+60000)}});expect((await accounts.read(owner.id)).entitlements).toContain('gallery.vip');await db.subscription.update({where:{id:vip.id},data:{graceUntil:now}});expect((await accounts.read(owner.id)).entitlements).not.toContain('gallery.vip');
});
test('supported deletion blocks fresh dashboard and profile mutation',async()=>{
 const owner=await user();const request=await requestData(owner.id,'DELETE');await processDataRequest(request.id);await expect(accounts.read(owner.id)).rejects.toThrow('AUTH_REQUIRED');await expect(accounts.update(owner.id,{name:'نباید ثبت شود'})).rejects.toThrow('AUTH_REQUIRED');
});
test('physical owner history keyset pages keep equal timestamps stable and preserve old list API',async()=>{
 const owner=await user(),other=await user();
 // Synthetic immutable canceled headers isolate history pagination from inventory settlement.
 async function row(userId:string){const id=randomUUID();return db.physicalOrder.create({data:{id,number:`TRV-${id}`,userId,idempotencyKey:id,requestHash:'fixture',snapshot:{lines:[]},shipping:{recipient:'مسافر آزمون',phone:'09123456789',city:'تهران',address:'خیابان آزمون پلاک یک',postalCode:'1234567890'},subtotalMinor:100n,taxMinor:0n,shippingMinor:0n,amountMinor:100n,currency:'IRR',policyVersion:'pagination-fixture',status:'CANCELED',provider:'local',providerReference:`local:${id}`,createdAt:now,expiresAt:new Date(now.getTime()+3600000)}});}
 for(let i=0;i<22;i++)await row(owner.id);const foreign=await row(other.id);const checkout=new PhysicalCheckoutRepository(db,localCommercePolicy(),()=>now);
 const first=await checkout.page(owner.id);expect(first.items).toHaveLength(20);const last=await checkout.page(owner.id,first.nextCursor);expect(last.items).toHaveLength(2);expect(last.nextCursor).toBeNull();const ids=[...first.items,...last.items].map(item=>item.id);expect(new Set(ids).size).toBe(22);expect(ids).not.toContain(foreign.id);expect(await checkout.list(owner.id)).toHaveLength(22);await expect(checkout.page(owner.id,'../../other')).rejects.toThrow('INVALID_CURSOR');await expect(checkout.page('missing')).rejects.toThrow('AUTH_REQUIRED');
});
