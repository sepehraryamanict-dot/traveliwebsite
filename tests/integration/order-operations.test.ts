import {afterAll,beforeAll,expect,test,vi} from 'vitest';
import {db} from '../../src/lib/db';
import {PhysicalCheckoutRepository} from '../../src/modules/commerce/infrastructure/checkout';
import {PrismaCommerceRepository} from '../../src/modules/commerce/infrastructure/repository';
import {ProductManagementService} from '../../src/modules/products/application/service';
import {PrismaProductRepository} from '../../src/modules/products/infrastructure/repository';
import {PrismaNarrativeRepository} from '../../src/modules/narrative/infrastructure/repository';
import {localCommercePolicy} from '../../src/modules/commerce/domain/checkout';
import {LocalPaymentProvider} from '../../src/modules/payments/local';
import {requestData,processDataRequest,downloadExport} from '../../src/modules/privacy/service';
const address={recipient:'خریدار آزمون',phone:'09123456789',city:'تهران',address:'خیابان آزمایش پلاک یک',postalCode:'1234567890'};
const provider=new LocalPaymentProvider('physical-local-test-secret-with-32-characters');
let sequence=0;const cart=new PrismaCommerceRepository(db);afterAll(()=>db.$disconnect());
async function fixture(){
 const prefix=`operations-${++sequence}`;const admin=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'},include:{roles:true}});const actor={id:admin.id,roles:admin.roles.map(r=>r.role)};const products=new ProductManagementService(new PrismaProductRepository(db),'IRR');
 let product=await products.create(actor,{storefront:'JEWELI',categoryId:'jeweli-rings',sku:prefix,slug:prefix,title:'کالای سفارش آزمایشی',body:'PUBLIC_ORDER',currency:'IRR',priceMinor:'100',specifications:[]});for(const next of ['Internal Review','Approved','Published'] as const)product=await products.move(actor,product.id,product.version,next);
 const narratives=new PrismaNarrativeRepository(db);let parent=await narratives.create(admin.id,{kind:'JOURNEY',locale:'fa',slug:prefix,title:'روایت سفارش',body:'PUBLIC_PARENT',journeyIds:[],links:[]});for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)parent=await narratives.mutate(admin.id,parent.id,parent.version,{kind:'move',next});let child=await narratives.create(admin.id,{kind:'EXPERIENCE',locale:'fa',slug:prefix,title:'تجربه سفارش',body:'PUBLIC_CHILD',journeyIds:[parent.id],links:[{kind:'product',id:product.id}]});for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)child=await narratives.mutate(admin.id,child.id,child.version,{kind:'move',next});
 const user=await db.user.create({data:{id:`${prefix}-buyer`,name:'خریدار',email:`${prefix}@example.test`}});const other=await db.user.create({data:{id:`${prefix}-other`,name:'دیگر',email:`${prefix}-other@example.test`}});await cart.adjustStock(admin.id,product.id,0,1,'موجودی آزمون سفارش');await cart.add(user.id,product.id,1);await cart.add(other.id,product.id,1);
 let now=new Date('2026-10-14T10:00:00Z');const repo=new PhysicalCheckoutRepository(db,localCommercePolicy({taxBasisPoints:'1000',shippingMinor:'10'}),()=>now);const review=await repo.review(user.id);const command={shipping:address,cartVersion:review.cartVersion,quoteDigest:review.digest,idempotencyKey:`${prefix}-request-key`};return {user,other,admin,actor,product,products,narratives,parent,child,repo,review,command,setNow:(time:Date)=>{now=time;}};
}
async function event(order:{id:string;amountMinor:string;currency:string},outcome:'success'|'failed'='success'){return provider.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:order.currency,outcome});}

import {PhysicalOperationsRepository} from '../../src/modules/commerce/infrastructure/operations';
import {LocalRefundProvider} from '../../src/modules/commerce/infrastructure/local-refund';
beforeAll(()=>vi.stubEnv('PAYMENT_PROVIDER','local'));afterAll(()=>vi.unstubAllEnvs());
const operations=new PhysicalOperationsRepository(db);
const refundProvider=new LocalRefundProvider('physical-refund-test-secret-with-32-characters');
async function paid(){const f=await fixture();const order=await f.repo.confirm(f.user.id,f.command);const payment=await event(order);await f.repo.settle(provider,payment.body,payment.signature);return {...f,order};}
const move=(next:string,expectedVersion:number,extra={})=>({next,expectedVersion,reason:'Operational acceptance test',...extra});

test('provider success before interrupted database apply retries one refund and releases stock once',async()=>{
 const f=await paid();await operations.requestRefund(f.user.id,f.order.id,{reason:'Fault injection before local application'});await operations.reviewRefund(f.admin.id,f.order.id,{decision:'APPROVED',expectedVersion:0,reason:'Approve interruption regression'});
 const attempts:string[]=[],completed=new Map<string,Awaited<ReturnType<typeof refundProvider.execute>>>();
 const adapter={name:'local',verify:refundProvider.verify.bind(refundProvider),execute:async(input:Parameters<typeof refundProvider.execute>[0])=>{attempts.push(input.refundId);let result=completed.get(input.refundId);if(!result){result=await refundProvider.execute(input);completed.set(input.refundId,result);}return result;}};
 const application=vi.spyOn(operations,'applyRefund').mockRejectedValueOnce(new Error('DB_APPLY_INTERRUPTED'));
 try{
  await expect(operations.executeRefund(f.admin.id,f.order.id,adapter)).rejects.toThrow('DB_APPLY_INTERRUPTED');expect(completed.size).toBe(1);const proof=[...completed.values()][0];expect(refundProvider.verify(proof.body,proof.signature).outcome).toBe('succeeded');
  expect((await operations.read(f.user.id,f.order.id)).refund?.status).toBe('APPROVED');expect(await db.stock.findUniqueOrThrow({where:{productId:f.product.id}})).toMatchObject({onHand:1,reserved:0,committed:1});
  expect((await operations.executeRefund(f.admin.id,f.order.id,adapter)).refund?.status).toBe('SUCCEEDED');await operations.executeRefund(f.admin.id,f.order.id,adapter);
  expect(attempts).toHaveLength(2);expect(new Set(attempts).size).toBe(1);expect(completed.size).toBe(1);expect(await db.stock.findUniqueOrThrow({where:{productId:f.product.id}})).toMatchObject({onHand:1,reserved:0,committed:0});expect(await db.physicalOperationEvent.count({where:{orderId:f.order.id,kind:'refund_verified'}})).toBe(1);expect(await f.repo.read(f.user.id,f.order.id)).toMatchObject({status:'PAID',paymentStatus:'PAID'});
 }finally{application.mockRestore();}
});
test('fresh roles and owner checks protect shipment; version and evidence guards preserve financial state',async()=>{
 const f=await paid();await expect(operations.adminList(f.user.id)).rejects.toThrow('FORBIDDEN');await expect(operations.read(f.other.id,f.order.id)).rejects.toThrow('NOT_FOUND');
 await expect(operations.move(f.user.id,f.order.id,move('PROCESSING',0))).rejects.toThrow('FORBIDDEN');
 await expect(operations.move(f.admin.id,f.order.id,move('SHIPPED',0))).rejects.toThrow();
 expect((await operations.move(f.admin.id,f.order.id,move('PROCESSING',0))).fulfillment).toBe('PROCESSING');
 await expect(operations.move(f.admin.id,f.order.id,move('PACKED',0))).rejects.toThrow('CONFLICT');
 await operations.move(f.admin.id,f.order.id,move('PACKED',1));
 await operations.move(f.admin.id,f.order.id,move('SHIPPED',2,{carrier:'Test carrier',tracking:'TRACK-123'}));
 await operations.move(f.admin.id,f.order.id,move('DELIVERED',3,{evidence:'Signed recipient acknowledgement'}));
 const done=await operations.move(f.admin.id,f.order.id,move('COMPLETED',4));expect(done).toMatchObject({fulfillment:'COMPLETED',version:5,carrier:'Test carrier',tracking:'TRACK-123'});expect(await db.stock.findUnique({where:{productId:f.product.id}})).toMatchObject({onHand:0,reserved:0,committed:0});expect(await db.physicalOrderItem.findMany({where:{orderId:f.order.id}})).toEqual([expect.objectContaining({state:'FULFILLED'})]);
 expect((await operations.read(f.admin.id,f.order.id,true)).admin).toMatchObject({deliveryEvidence:'Signed recipient acknowledgement'});
 expect(JSON.stringify(await operations.read(f.user.id,f.order.id))).not.toContain('Signed recipient acknowledgement');
 expect(JSON.stringify(await operations.adminList(f.admin.id))).not.toContain('Signed recipient acknowledgement');
 expect(await f.repo.read(f.user.id,f.order.id)).toMatchObject({status:'PAID',paymentStatus:'PAID',amountMinor:'120'});
 await expect(db.physicalOperationEvent.updateMany({where:{orderId:f.order.id},data:{reason:'changed'}})).rejects.toThrow();
});
test('full refund is reviewed, verified and releases committed stock exactly once without erasing payment',async()=>{
 const f=await paid();await expect(operations.requestRefund(f.other.id,f.order.id,{reason:'Refund requested'})).rejects.toThrow('NOT_FOUND');
 await operations.requestRefund(f.user.id,f.order.id,{reason:'Please cancel before shipment'});
 await expect(operations.move(f.admin.id,f.order.id,move('PROCESSING',0))).rejects.toThrow('REFUND_BLOCKS_FULFILLMENT');
 await expect(operations.executeRefund(f.admin.id,f.order.id,refundProvider)).rejects.toThrow('INVALID_TRANSITION');
 await operations.reviewRefund(f.admin.id,f.order.id,{decision:'APPROVED',expectedVersion:0,reason:'Eligible before dispatch'});
 const saved=await operations.read(f.user.id,f.order.id);expect(saved.refund).toMatchObject({status:'APPROVED',amountMinor:'120'});
 const instruction={refundId:saved.refund!.id,orderId:f.order.id,amountMinor:'120',currency:'IRR',providerReference:`local:${f.order.id}`};
 const forged=await refundProvider.execute({...instruction,amountMinor:'119'});await expect(operations.applyRefund(refundProvider,forged.body,forged.signature)).rejects.toThrow('FORBIDDEN');
 const result=await operations.executeRefund(f.admin.id,f.order.id,refundProvider);expect(result.refund?.status).toBe('SUCCEEDED');
 const proof=await refundProvider.execute(instruction);await operations.applyRefund(refundProvider,proof.body,proof.signature);await operations.executeRefund(f.admin.id,f.order.id,refundProvider);
 expect(await db.stock.findUnique({where:{productId:f.product.id}})).toMatchObject({reserved:0,committed:0});expect(await f.repo.read(f.user.id,f.order.id)).toMatchObject({status:'PAID',paymentStatus:'PAID'});
 await expect(db.physicalRefund.update({where:{orderId:f.order.id},data:{amountMinor:1n}})).rejects.toThrow();
});
test('refund versus dispatch serializes to one outcome; rejection restores operational eligibility',async()=>{
 const f=await paid();await operations.move(f.admin.id,f.order.id,move('PROCESSING',0));await operations.move(f.admin.id,f.order.id,move('PACKED',1));
 const results=await Promise.allSettled([operations.move(f.admin.id,f.order.id,move('SHIPPED',2,{carrier:'Test carrier',tracking:'TRACK-456'})),operations.requestRefund(f.user.id,f.order.id,{reason:'Please stop dispatch'})]);expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);
 const view=await operations.read(f.user.id,f.order.id);if(view.refund){await operations.reviewRefund(f.admin.id,f.order.id,{decision:'REJECTED',expectedVersion:0,reason:'Owner withdrew the request'});await operations.move(f.admin.id,f.order.id,move('SHIPPED',2,{carrier:'Test carrier',tracking:'TRACK-456'}));}
 expect((await operations.read(f.user.id,f.order.id)).fulfillment).toBe('SHIPPED');await expect(operations.requestRefund(f.user.id,f.order.id,{reason:'After shipping request'})).rejects.toThrow('REFUND_INELIGIBLE');
});
test('provider outage leaves approved refund retryable; deleted-owner late payment can be compensated',async()=>{
 const f=await paid();await operations.requestRefund(f.user.id,f.order.id,{reason:'Cancel before shipment'});await operations.reviewRefund(f.admin.id,f.order.id,{decision:'APPROVED',expectedVersion:0,reason:'Approved full local refund'});
 await expect(operations.executeRefund(f.admin.id,f.order.id,{...refundProvider,name:'local',verify:refundProvider.verify.bind(refundProvider),execute:async()=>{throw new Error('PROVIDER_UNAVAILABLE');}})).rejects.toThrow('PROVIDER_UNAVAILABLE');expect((await operations.read(f.user.id,f.order.id)).refund?.status).toBe('APPROVED');
 const g=await fixture();const pending=await g.repo.confirm(g.user.id,g.command);const deletion=await requestData(g.user.id,'DELETE');await processDataRequest(deletion.id);const late=await event(pending);await g.repo.settle(provider,late.body,late.signature);await operations.requestRefund(g.admin.id,pending.id,{reason:'Compensate late verified payment'});await operations.reviewRefund(g.admin.id,pending.id,{decision:'APPROVED',expectedVersion:0,reason:'Verified late payment compensation'});expect((await operations.executeRefund(g.admin.id,pending.id,refundProvider)).refund?.status).toBe('SUCCEEDED');expect(await db.stock.findUnique({where:{productId:g.product.id}})).toMatchObject({reserved:0,committed:0});
 const exported=await requestData(f.user.id,'EXPORT');await processDataRequest(exported.id);expect(JSON.stringify(await downloadExport(exported.id,f.user.id))).toContain('APPROVED');expect((await operations.executeRefund(f.admin.id,f.order.id,refundProvider)).refund?.status).toBe('SUCCEEDED');
});

test('re-request after rejection requires the current refund version and revoked admins cannot mutate',async()=>{
 const f=await paid();await operations.requestRefund(f.user.id,f.order.id,{reason:'Please cancel order'});await operations.reviewRefund(f.admin.id,f.order.id,{decision:'REJECTED',expectedVersion:0,reason:'Request rejected for review'});
 await expect(operations.requestRefund(f.user.id,f.order.id,{reason:'Please reconsider request'})).rejects.toThrow('CONFLICT');
 await operations.requestRefund(f.user.id,f.order.id,{reason:'Please reconsider request',expectedVersion:1});expect((await operations.read(f.user.id,f.order.id)).refund).toMatchObject({status:'REQUESTED',version:2});
 const temporary=await db.user.create({data:{id:'operations-revoked-admin',name:'Operator',email:'operations-revoked-admin@example.test',roles:{create:{role:'Admin'}}}});await db.roleAssignment.deleteMany({where:{userId:temporary.id}});await expect(operations.reviewRefund(temporary.id,f.order.id,{decision:'APPROVED',expectedVersion:2,reason:'Stale role cannot approve'})).rejects.toThrow('FORBIDDEN');
});
