import {afterAll,beforeAll,expect,test,vi} from 'vitest';
import {randomUUID} from 'node:crypto';
import type {Prisma} from '@prisma/client';
import {db} from '../../src/lib/db';
import {PhotoOffersRepository} from '../../src/modules/gallery/photo-offers';
import {LocalOriginalStorage,type OriginalStorage} from '../../src/modules/gallery/original-storage';
import {PhotoCheckoutRepository} from '../../src/modules/commerce/infrastructure/photo-checkout';
import {PhotoDownloadRepository} from '../../src/modules/commerce/infrastructure/photo-download';
import {DevelopmentCommercePolicy} from '../../src/modules/commerce/domain/pricing';
import {LocalPaymentProvider} from '../../src/modules/payments/local';
import {LocalRefundProvider} from '../../src/modules/commerce/infrastructure/local-refund';
import {assignPublic,hasEntitlement} from '../../src/modules/membership/infrastructure';
import {requestData,processDataRequest,downloadExport} from '../../src/modules/privacy/service';
const storage=new LocalOriginalStorage(),offers=new PhotoOffersRepository(db,storage,'IRR');
const payment=new LocalPaymentProvider('photo-payment-test-secret-at-least-32-characters');
const refunds=new LocalRefundProvider('photo-refund-test-secret-at-least-32-characters');
let sequence=0;beforeAll(()=>vi.stubEnv('PAYMENT_PROVIDER','local'));afterAll(async()=>{vi.unstubAllEnvs();await db.$disconnect();});
async function fixture(tier='public'){
 const prefix=`photo-commerce-${Date.now()}-${++sequence}`;let now=new Date('2026-10-15T10:00:00Z');const clock=()=>now;
 const admin=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}});
 const user=await db.user.create({data:{id:`${prefix}-buyer`,name:'خریدار عکس',email:`${prefix}@example.test`}});await assignPublic(db,user.id);
 const other=await db.user.create({data:{id:`${prefix}-other`,name:'دیگر',email:`${prefix}-other@example.test`}});await assignPublic(db,other.id);
 const item=await db.galleryItem.create({data:{id:prefix,galleryId:tier,title:'پیش‌نمایش',publicPreview:'PUBLIC_PHOTO_SAMPLE',protectedBody:'PRIVATE_PHOTO_BODY',mediaId:`media-${tier}`}});
 const media=await offers.registerOriginal(admin.id,storage.candidates()[0].key);
 const definition={title:'مجوز عکس آزمایشی',description:'فایل نمونهٔ خصوصی برای خرید آزمایشی.',licenseName:'مجوز غیرانحصاری نمونه',licenseVersion:'test-v1',terms:'فقط اصل ترسیمی محلی؛ هیچ حق استفادهٔ تجاری از تصویر واقعی منتقل نمی‌شود.',originalMediaId:media.id,currency:'IRR',priceMinor:'1000000'};
 let offer=await offers.create(admin.id,item.id,definition);for(const next of ['Review','Published'])offer=await offers.move(admin.id,offer.id,{next,expectedVersion:offer.version,reason:'Publish photo commerce fixture'});
 const repo=new PhotoCheckoutRepository(db,new DevelopmentCommercePolicy(),clock);
 return {prefix,admin,user,other,item,media,definition,offer,repo,clock,setNow:(value:Date)=>{now=value;}};
}
async function confirm(f:Awaited<ReturnType<typeof fixture>>,key=`${f.prefix}-request-key`){const review=await f.repo.review(f.user.id,f.offer.id);return f.repo.confirm(f.user.id,f.offer.id,{quoteDigest:review.digest,idempotencyKey:key});}
async function paid(){const f=await fixture();const order=await confirm(f);const event=payment.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:order.currency,outcome:'success'});await f.repo.settle(payment,event.body,event.signature);return {...f,order:await f.repo.read(f.user.id,order.id),event};}
const reason='Photo local refund acceptance';
test('photo confirmation is owner-scoped, server-priced and idempotent across concurrent keys and verified replay',async()=>{
 const f=await fixture();const review=await f.repo.review(f.user.id,f.offer.id);const command={quoteDigest:review.digest,idempotencyKey:`${f.prefix}-request-key`};
 await expect(f.repo.confirm(f.user.id,f.offer.id,{...command,amountMinor:'1'})).rejects.toThrow();
 const [a,b]=await Promise.all([f.repo.confirm(f.user.id,f.offer.id,command),f.repo.confirm(f.user.id,f.offer.id,{...command,idempotencyKey:`${f.prefix}-second-key`})]);expect(a.id).toBe(b.id);
 await expect(f.repo.read(f.other.id,a.id)).rejects.toThrow('NOT_FOUND');
 const forged=payment.simulate({orderId:a.id,amountMinor:'1',currency:a.currency,outcome:'success'});await expect(f.repo.settle(payment,forged.body,forged.signature)).rejects.toThrow('FORBIDDEN');expect(await db.photoLicense.count({where:{orderId:a.id}})).toBe(0);
 const event=payment.simulate({orderId:a.id,amountMinor:a.amountMinor,currency:a.currency,outcome:'success'});await f.repo.settle(payment,event.body,event.signature);expect(await f.repo.settle(payment,event.body,event.signature)).toMatchObject({replayed:true});
 const received=await f.repo.read(f.user.id,a.id);expect(received).toMatchObject({status:'PAID',paymentStatus:'PAID',license:{status:'ACTIVE'}});
 expect(await confirm(f,`${f.prefix}-owned-key`)).toMatchObject({id:a.id});expect(await db.photoLicense.count({where:{userId:f.user.id,offerId:f.offer.id,status:'ACTIVE'}})).toBe(1);
 for(const hidden of [f.media.id,storage.candidates()[0].key,'PRIVATE_PHOTO_BODY'])expect(JSON.stringify(received)).not.toContain(hidden);
});
test('photo changed quotes conflict and confirmed terms remain immutable across new publication',async()=>{
 const f=await fixture();const before=await f.repo.review(f.user.id,f.offer.id);
 let offer=await offers.edit(f.admin.id,f.offer.id,f.offer.version,{...f.definition,priceMinor:'2000000',terms:'NEW_APPROVED_TERMS for the next immutable sample revision'});for(const next of ['Review','Published'])offer=await offers.move(f.admin.id,offer.id,{next,expectedVersion:offer.version,reason:'Publish changed photo terms'});
 await expect(f.repo.confirm(f.user.id,f.offer.id,{quoteDigest:before.digest,idempotencyKey:`frozen-${f.prefix}`})).rejects.toThrow('CONFLICT');
 const order=await confirm(f);expect(order.amountMinor).toBe('2000000');
 await offers.edit(f.admin.id,offer.id,offer.version,{...f.definition,title:'NEW_PRIVATE_DRAFT'});
 const event=payment.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:order.currency,outcome:'success'});await f.repo.settle(payment,event.body,event.signature);
 expect((await f.repo.read(f.user.id,order.id)).definition.terms).toContain('NEW_APPROVED_TERMS');
 await expect(db.photoOrder.update({where:{id:order.id},data:{amountMinor:1n}})).rejects.toThrow('immutable');await expect(db.photoPaymentEvent.deleteMany({where:{orderId:order.id}})).rejects.toThrow('append-only');
});
test('cancelled, expired or deleted photo payment success is compensation only and never a new right',async()=>{
 for(const mode of ['cancel','expiry','delete']){
  const f=await fixture();const order=await confirm(f);
  if(mode==='cancel')await f.repo.cancel(f.user.id,order.id);else if(mode==='expiry')f.setNow(new Date(f.clock().getTime()+16*60000));else{const request=await requestData(f.user.id,'DELETE');await processDataRequest(request.id);}
  const event=payment.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:order.currency,outcome:'success'});await f.repo.settle(payment,event.body,event.signature);
  expect(await db.photoOrder.findUniqueOrThrow({where:{id:order.id}})).toMatchObject({paymentStatus:'REFUND_REQUIRED'});expect(await db.photoLicense.count({where:{orderId:order.id}})).toBe(0);
  if(mode==='delete'){await expect(f.repo.read(f.user.id,order.id)).rejects.toThrow('AUTH_REQUIRED');await f.repo.requestRefund(f.admin.id,order.id,{reason});await f.repo.reviewRefund(f.admin.id,order.id,{expectedVersion:0,decision:'APPROVED',reason});expect((await f.repo.executeRefund(f.admin.id,order.id,refunds)).refund?.status).toBe('SUCCEEDED');}
 }
});
test('VIP viewing and paid-original delivery remain independent after membership expiry and withdrawal',async()=>{
 const f=await fixture('vip');await expect(f.repo.review(f.user.id,f.offer.id)).rejects.toThrow('FORBIDDEN');
 const subscription=await db.subscription.create({data:{userId:f.user.id,planVersionId:'vip-v1',status:'ACTIVE',expiresAt:new Date(f.clock().getTime()+86400000),grants:{create:{userId:f.user.id,entitlementCode:'gallery.vip'}}}});
 const order=await confirm(f);const event=payment.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:order.currency,outcome:'success'});await f.repo.settle(payment,event.body,event.signature);const license=(await f.repo.read(f.user.id,order.id)).license!;
 await db.subscription.update({where:{id:subscription.id},data:{status:'EXPIRED'}});expect(await hasEntitlement(f.user.id,'gallery.vip')).toBe(false);
 await offers.move(f.admin.id,f.offer.id,{next:'Unpublished',expectedVersion:f.offer.version,reason:'Withdraw offer after acquisition'});expect(await offers.publicDetail(f.item.id)).toBeNull();
 const downloads=new PhotoDownloadRepository(db,storage,f.clock);await expect(downloads.read(f.other.id,license.id)).rejects.toThrow('NOT_FOUND');expect((await downloads.read(f.user.id,license.id)).body).toContain('LOCAL LICENSE SAMPLE');
});
test('full photo refund is reviewed separately, retryable with one ID, revokes once and permits a later acquisition',async()=>{
 const f=await paid();await f.repo.requestRefund(f.user.id,f.order.id,{reason});
 await f.repo.reviewRefund(f.admin.id,f.order.id,{expectedVersion:0,decision:'REJECTED',reason});await expect(f.repo.requestRefund(f.user.id,f.order.id,{reason,expectedVersion:0})).rejects.toThrow('CONFLICT');
 await f.repo.requestRefund(f.user.id,f.order.id,{reason,expectedVersion:1});const requested=await f.repo.read(f.user.id,f.order.id);await f.repo.reviewRefund(f.admin.id,f.order.id,{expectedVersion:requested.refund!.version,decision:'APPROVED',reason});
 await expect(f.repo.executeRefund(f.user.id,f.order.id,refunds)).rejects.toThrow('FORBIDDEN');expect((await f.repo.read(f.user.id,f.order.id)).refund?.status).toBe('APPROVED');
 const calls:string[]=[];const flaky={name:'local',verify:refunds.verify.bind(refunds),execute:async(input:Parameters<typeof refunds.execute>[0])=>{calls.push(input.refundId);if(calls.length===1)throw new Error('PROVIDER_OUTAGE');return refunds.execute(input);}};
 await expect(f.repo.executeRefund(f.admin.id,f.order.id,flaky)).rejects.toThrow('PROVIDER_OUTAGE');const refunded=await f.repo.executeRefund(f.admin.id,f.order.id,flaky);expect(calls[0]).toBe(calls[1]);expect(refunded).toMatchObject({status:'PAID',license:{status:'REVOKED'},refund:{status:'SUCCEEDED'}});
 await f.repo.executeRefund(f.admin.id,f.order.id,flaky);expect(calls).toHaveLength(2);
 const next=await confirm(f,`${f.prefix}-repurchase-key`);expect(next.id).not.toBe(f.order.id);const event=payment.simulate({orderId:next.id,amountMinor:next.amountMinor,currency:next.currency,outcome:'success'});await f.repo.settle(payment,event.body,event.signature);expect(await db.photoLicense.count({where:{userId:f.user.id,offerId:f.offer.id}})).toBe(2);expect(await db.photoLicense.count({where:{userId:f.user.id,offerId:f.offer.id,status:'ACTIVE'}})).toBe(1);
});
test('database rejects forged license ownership and duplicate active acquisitions',async()=>{
 const f=await paid();await expect(db.photoLicense.update({where:{id:f.order.license!.id},data:{userId:f.other.id}})).rejects.toThrow('immutable');
 const stored=await db.photoOrder.findUniqueOrThrow({where:{id:f.order.id}});const id=randomUUID();const duplicate=await db.photoOrder.create({data:{...stored,snapshot:stored.snapshot as Prisma.InputJsonObject,id,number:`PHO-${id}`,idempotencyKey:`native-${id}`,providerReference:`local:${id}`}});
 await expect(db.photoLicense.create({data:{orderId:duplicate.id,userId:f.other.id,offerId:f.offer.id}})).rejects.toThrow();
 await expect(db.photoLicense.create({data:{orderId:duplicate.id,userId:f.user.id,offerId:f.offer.id}})).rejects.toThrow();
 expect(await db.photoLicense.count({where:{userId:f.user.id,offerId:f.offer.id,status:'ACTIVE'}})).toBe(1);
});
function gatedStorage(){let enter!:()=>void,release!:()=>void;const entered=new Promise<void>(resolve=>{enter=resolve;}),wait=new Promise<void>(resolve=>{release=resolve;});const port:OriginalStorage={name:'gated-local',candidates:()=>storage.candidates(),read:async key=>{enter();await wait;return storage.read(key);}};return {port,entered,release};}
test('storage outage consumes no download and successful original delivery closes the development refund window',async()=>{
 const f=await paid();const failing:OriginalStorage={name:'failed-local',candidates:()=>storage.candidates(),read:async()=>{throw new Error('STORAGE_OUTAGE');}};
 await expect(new PhotoDownloadRepository(db,failing,f.clock).read(f.user.id,f.order.license!.id)).rejects.toThrow('STORAGE_OUTAGE');expect((await db.photoLicense.findUniqueOrThrow({where:{id:f.order.license!.id}})).firstDownloadedAt).toBeNull();
 const file=await new PhotoDownloadRepository(db,storage,f.clock).read(f.user.id,f.order.license!.id);expect(file.mimeType).toBe('image/svg+xml');expect(file.filename).toMatch(/^[a-zA-Z0-9.-]+\.svg$/);
 await expect(f.repo.requestRefund(f.user.id,f.order.id,{reason})).rejects.toThrow('REFUND_UNAVAILABLE');
});
test('refund request winning during a storage read denies bytes at final authorization',async()=>{
 const f=await paid(),gate=gatedStorage();const pending=new PhotoDownloadRepository(db,gate.port,f.clock).read(f.user.id,f.order.license!.id);await gate.entered;
 try{await f.repo.requestRefund(f.user.id,f.order.id,{reason});}finally{gate.release();}
 await expect(pending).rejects.toThrow('FORBIDDEN');expect((await db.photoLicense.findUniqueOrThrow({where:{id:f.order.license!.id}})).firstDownloadedAt).toBeNull();
});
test('deletion winning during a storage read prevents output and export is owner-scoped financial evidence',async()=>{
 const f=await paid();const request=await requestData(f.user.id,'EXPORT');await processDataRequest(request.id);const data=JSON.stringify(await downloadExport(request.id,f.user.id));expect(data).toContain(f.order.id);expect(data).not.toContain(storage.candidates()[0].key);
 await expect(downloadExport(request.id,f.other.id)).rejects.toThrow('FORBIDDEN');
 const gate=gatedStorage(),pending=new PhotoDownloadRepository(db,gate.port,f.clock).read(f.user.id,f.order.license!.id);await gate.entered;
 try{const deletion=await requestData(f.user.id,'DELETE');await processDataRequest(deletion.id);}finally{gate.release();}
 await expect(pending).rejects.toThrow('AUTH_REQUIRED');expect(await db.photoOrder.count({where:{id:f.order.id}})).toBe(1);await expect(downloadExport(request.id,f.user.id)).rejects.toThrow('FORBIDDEN');
});
test('photo refund retries the same provider success after failed application and revokes once',async()=>{
 const f=await paid();await f.repo.requestRefund(f.user.id,f.order.id,{reason});await f.repo.reviewRefund(f.admin.id,f.order.id,{expectedVersion:0,decision:'APPROVED',reason});
 const attempts:string[]=[],completed=new Map<string,Awaited<ReturnType<typeof refunds.execute>>>();const adapter={name:'local',verify:refunds.verify.bind(refunds),execute:async(input:Parameters<typeof refunds.execute>[0])=>{attempts.push(input.refundId);let result=completed.get(input.refundId);if(!result){result=await refunds.execute(input);completed.set(input.refundId,result);}return result;}};
 const application=vi.spyOn(f.repo,'applyRefund').mockRejectedValueOnce(new Error('DB_APPLY_INTERRUPTED'));
 try{await expect(f.repo.executeRefund(f.admin.id,f.order.id,adapter)).rejects.toThrow('DB_APPLY_INTERRUPTED');expect(completed.size).toBe(1);expect(await f.repo.read(f.user.id,f.order.id)).toMatchObject({license:{status:'ACTIVE'},refund:{status:'APPROVED'}});expect(await f.repo.executeRefund(f.admin.id,f.order.id,adapter)).toMatchObject({status:'PAID',license:{status:'REVOKED'},refund:{status:'SUCCEEDED'}});await f.repo.executeRefund(f.admin.id,f.order.id,adapter);expect(attempts).toHaveLength(2);expect(new Set(attempts).size).toBe(1);expect(completed.size).toBe(1);expect(await db.auditEvent.count({where:{resourceId:f.order.id,action:'photo_refund.verified'}})).toBe(1);}finally{application.mockRestore();}
});

test('photo history keyset pages keep equal timestamps stable and forged cursors cannot expose another owner',async()=>{
 const f=await fixture();const first=await confirm(f);const stored=await db.photoOrder.findUniqueOrThrow({where:{id:first.id}});
 const rows=Array.from({length:21},()=>{const id=randomUUID();return {...stored,snapshot:stored.snapshot as Prisma.InputJsonObject,id,number:`PHO-${id}`,idempotencyKey:`page-${id}`,providerReference:`local:${id}`};});await db.photoOrder.createMany({data:rows});
 const foreignId=randomUUID();await db.photoOrder.create({data:{...stored,snapshot:stored.snapshot as Prisma.InputJsonObject,id:foreignId,userId:f.other.id,number:`PHO-${foreignId}`,idempotencyKey:`page-${foreignId}`,providerReference:`local:${foreignId}`}});
 const a=await f.repo.page(f.user.id);expect(a.items).toHaveLength(20);expect(a.nextCursor).toBeTruthy();const b=await f.repo.page(f.user.id,a.nextCursor!);expect(b.items).toHaveLength(2);expect(b.nextCursor).toBeNull();
 const ids=[...a.items,...b.items].map(item=>item.id);expect(new Set(ids).size).toBe(22);expect(ids).not.toContain(foreignId);await expect(f.repo.page(f.user.id,'../../foreign')).rejects.toThrow('INVALID_CURSOR');
});
