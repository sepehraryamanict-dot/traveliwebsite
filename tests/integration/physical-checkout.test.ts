import {afterAll,expect,test} from 'vitest';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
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
test('Iran country survives order snapshot and replay while foreign country creates no order',async()=>{
 const f=await fixture();
 await expect(f.repo.confirm(f.user.id,{...f.command,shipping:{...address,countryCode:'TR'}})).rejects.toThrow();
 expect(await db.physicalOrder.count({where:{userId:f.user.id}})).toBe(0);
 const input={...f.command,shipping:{...address,countryCode:'IR' as const}};
 const order=await f.repo.confirm(f.user.id,input);
 expect((await f.repo.read(f.user.id,order.id)).shipping).toMatchObject({countryCode:'IR'});
 expect((await f.repo.confirm(f.user.id,input)).id).toBe(order.id);
 expect((await db.physicalOrder.findUniqueOrThrow({where:{id:order.id}})).shipping).toMatchObject({countryCode:'IR'});
});
let sequence=0;const cart=new PrismaCommerceRepository(db);afterAll(()=>db.$disconnect());
async function fixture(){
 const prefix=`physical-${++sequence}`;const admin=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'},include:{roles:true}});const actor={id:admin.id,roles:admin.roles.map(r=>r.role)};const products=new ProductManagementService(new PrismaProductRepository(db),'IRR');
 let product=await products.create(actor,{storefront:'JEWELI',categoryId:'jeweli-rings',sku:prefix,slug:prefix,title:'کالای سفارش آزمایشی',body:'PUBLIC_ORDER',currency:'IRR',priceMinor:'100',specifications:[]});for(const next of ['Internal Review','Approved','Published'] as const)product=await products.move(actor,product.id,product.version,next);
 const narratives=new PrismaNarrativeRepository(db);let parent=await narratives.create(admin.id,{kind:'JOURNEY',locale:'fa',slug:prefix,title:'روایت سفارش',body:'PUBLIC_PARENT',journeyIds:[],links:[]});for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)parent=await narratives.mutate(admin.id,parent.id,parent.version,{kind:'move',next});let child=await narratives.create(admin.id,{kind:'EXPERIENCE',locale:'fa',slug:prefix,title:'تجربه سفارش',body:'PUBLIC_CHILD',journeyIds:[parent.id],links:[{kind:'product',id:product.id}]});for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)child=await narratives.mutate(admin.id,child.id,child.version,{kind:'move',next});
 const user=await db.user.create({data:{id:`${prefix}-buyer`,name:'خریدار',email:`${prefix}@example.test`}});const other=await db.user.create({data:{id:`${prefix}-other`,name:'دیگر',email:`${prefix}-other@example.test`}});await cart.adjustStock(admin.id,product.id,0,1,'موجودی آزمون سفارش');await cart.add(user.id,product.id,1);await cart.add(other.id,product.id,1);
 let now=new Date('2026-10-14T10:00:00Z');const repo=new PhysicalCheckoutRepository(db,localCommercePolicy({taxBasisPoints:'1000',shippingMinor:'10'}),()=>now);const review=await repo.review(user.id);const command={shipping:address,cartVersion:review.cartVersion,quoteDigest:review.digest,idempotencyKey:`${prefix}-request-key`};return {user,other,admin,actor,product,products,narratives,parent,child,repo,review,command,setNow:(time:Date)=>{now=time;}};
}
async function event(order:{id:string;amountMinor:string;currency:string},outcome:'success'|'failed'='success'){return provider.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:order.currency,outcome});}
test('confirm reserves last unit atomically, clears cart and replays only identical owner commands',async()=>{
 const f=await fixture();const otherReview=await f.repo.review(f.other.id);const results=await Promise.allSettled([f.repo.confirm(f.user.id,f.command),f.repo.confirm(f.other.id,{...f.command,cartVersion:otherReview.cartVersion,quoteDigest:otherReview.digest})]);expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);const winner=results.find(r=>r.status==='fulfilled')!;if(winner.status!=='fulfilled')throw new Error('No winner');const userId=results[0].status==='fulfilled'?f.user.id:f.other.id;const command=results[0].status==='fulfilled'?f.command:{...f.command,cartVersion:otherReview.cartVersion,quoteDigest:otherReview.digest};const order=winner.value;
 expect(order).toMatchObject({status:'PENDING',amountMinor:'120',subtotalMinor:'100',taxMinor:'10',shippingMinor:'10'});expect(order.number).toMatch(/^TRV-/);expect((await cart.read(userId)).items).toHaveLength(0);expect(await db.stock.findUnique({where:{productId:f.product.id}})).toMatchObject({reserved:1,committed:0});expect((await f.repo.confirm(userId,command)).id).toBe(order.id);await expect(f.repo.confirm(userId,{...command,shipping:{...address,city:'شیراز'}})).rejects.toThrow('CONFLICT');await expect(f.repo.read(userId===f.user.id?f.other.id:f.user.id,order.id)).rejects.toThrow('NOT_FOUND');expect(await db.physicalOrderItem.count({where:{orderId:order.id}})).toBe(1);
});
test('changed published prices or withdrawn narrative reject stale reviews with no allocation',async()=>{
 const f=await fixture();let edited=await f.products.edit(f.actor,f.product.id,f.product.version,{categoryId:'jeweli-rings',slug:f.product.slug,title:'قیمت تازه',body:'PUBLIC_PRICE',currency:'IRR',priceMinor:'200',specifications:[]});for(const next of ['Internal Review','Approved','Published'] as const)edited=await f.products.move(f.actor,edited.id,edited.version,next);await expect(f.repo.confirm(f.user.id,f.command)).rejects.toThrow('CONFLICT');expect((await cart.read(f.user.id)).items).toHaveLength(1);expect(await db.stock.findUnique({where:{productId:f.product.id}})).toMatchObject({reserved:0,committed:0});await f.narratives.mutate(f.admin.id,f.parent.id,f.parent.version,{kind:'move',next:'Archived'});await expect(f.repo.review(f.user.id)).rejects.toThrow('NOT_SELLABLE');
});
test('verified settlement commits once, snapshots stay immutable and forged events never mark paid',async()=>{
 const f=await fixture();const order=await f.repo.confirm(f.user.id,f.command);const paid=await event(order);await expect(f.repo.settle(provider,paid.body,'0'.repeat(64))).rejects.toThrow('FORBIDDEN');const forged=await event({...order,amountMinor:'1'});await expect(f.repo.settle(provider,forged.body,forged.signature)).rejects.toThrow('FORBIDDEN');await Promise.all([f.repo.settle(provider,paid.body,paid.signature),f.repo.settle(provider,paid.body,paid.signature)]);expect(await f.repo.read(f.user.id,order.id)).toMatchObject({status:'PAID',paymentStatus:'PAID',amountMinor:'120'});expect(await db.stock.findUnique({where:{productId:f.product.id}})).toMatchObject({reserved:0,committed:1});expect(await db.physicalPaymentEvent.count({where:{orderId:order.id}})).toBe(1);await expect(f.repo.cancel(f.user.id,order.id)).rejects.toThrow('INVALID_TRANSITION');await expect(db.physicalOrder.update({where:{id:order.id},data:{amountMinor:1n}})).rejects.toThrow('immutable');await expect(db.physicalOrderItem.updateMany({where:{orderId:order.id},data:{quantity:2}})).rejects.toThrow('immutable');
});
test('cancel and expiry release once; late verified payment creates compensation requirement without stock',async()=>{
 const f=await fixture();const order=await f.repo.confirm(f.user.id,f.command);await f.repo.cancel(f.user.id,order.id);await f.repo.cancel(f.user.id,order.id);const paid=await event(order);await f.repo.settle(provider,paid.body,paid.signature);await f.repo.settle(provider,paid.body,paid.signature);expect(await f.repo.read(f.user.id,order.id)).toMatchObject({status:'CANCELED',paymentStatus:'REFUND_REQUIRED'});expect(await db.stock.findUnique({where:{productId:f.product.id}})).toMatchObject({reserved:0,committed:0});
 const g=await fixture();const expired=await g.repo.confirm(g.user.id,g.command);g.setNow(new Date(expired.expiresAt));await g.repo.expire();await g.repo.expire();expect(await g.repo.read(g.user.id,expired.id)).toMatchObject({status:'EXPIRED'});const late=await event(expired);await g.repo.settle(provider,late.body,late.signature);expect(await g.repo.read(g.user.id,expired.id)).toMatchObject({paymentStatus:'REFUND_REQUIRED'});expect(await db.stock.findUnique({where:{productId:g.product.id}})).toMatchObject({reserved:0,committed:0});
});
test('failed payment releases and account deletion preserves financial evidence but prevents shopper commands',async()=>{
 const f=await fixture();const order=await f.repo.confirm(f.user.id,f.command);const failed=await event(order,'failed');await f.repo.settle(provider,failed.body,failed.signature);expect(await f.repo.read(f.user.id,order.id)).toMatchObject({status:'FAILED',paymentStatus:'FAILED'});expect(await db.stock.findUnique({where:{productId:f.product.id}})).toMatchObject({reserved:0,committed:0});
 const g=await fixture();const pending=await g.repo.confirm(g.user.id,g.command);const exportRequest=await requestData(g.user.id,'EXPORT');await processDataRequest(exportRequest.id);expect(JSON.stringify(await downloadExport(exportRequest.id,g.user.id))).toContain(pending.number);const deletion=await requestData(g.user.id,'DELETE');await processDataRequest(deletion.id);expect(await db.stock.findUnique({where:{productId:g.product.id}})).toMatchObject({reserved:0,committed:0});expect(await db.physicalOrder.findUnique({where:{id:pending.id}})).toMatchObject({status:'CANCELED'});await expect(g.repo.review(g.user.id)).rejects.toThrow('AUTH_REQUIRED');await expect(g.repo.read(g.user.id,pending.id)).rejects.toThrow('AUTH_REQUIRED');const late=await event(pending);await g.repo.settle(provider,late.body,late.signature);expect(await db.physicalOrder.findUnique({where:{id:pending.id}})).toMatchObject({paymentStatus:'REFUND_REQUIRED'});
});
test('reading an expired owned receipt releases its reservation and removes the waiting state',async()=>{
 const f=await fixture();const order=await f.repo.confirm(f.user.id,f.command);f.setNow(new Date(order.expiresAt));expect(await f.repo.read(f.user.id,order.id)).toMatchObject({status:'EXPIRED'});expect(await db.stock.findUnique({where:{productId:f.product.id}})).toMatchObject({reserved:0,committed:0});expect((await f.repo.list(f.user.id))[0].status).toBe('EXPIRED');
});
test('supervised expiry worker releases abandoned reservations without a local payment configuration',async()=>{
 const f=await fixture();f.setNow(new Date(Date.now()-16*60000));const order=await f.repo.confirm(f.user.id,f.command);
 const child=spawn(process.execPath,['node_modules/tsx/dist/cli.mjs','scripts/commerce-expire.ts','--watch'],{env:{...process.env,NODE_ENV:'production',PAYMENT_PROVIDER:'external'},stdio:['ignore','pipe','pipe'],windowsHide:true});
 try{await new Promise<void>((accept,reject)=>{const timeout=setTimeout(()=>reject(new Error('Expiry worker did not report a batch')),10000);child.stdout.on('data',chunk=>{if(String(chunk).includes('expiredOrders')){clearTimeout(timeout);accept();}});child.once('error',reject);child.once('exit',code=>{if(code!==null&&code!==0)reject(new Error('Expiry worker failed'));});});await delay(500);expect(child.exitCode).toBeNull();expect(await db.physicalOrder.findUnique({where:{id:order.id}})).toMatchObject({status:'EXPIRED'});expect(await db.stock.findUnique({where:{productId:f.product.id}})).toMatchObject({reserved:0,committed:0});}
 finally{if(child.exitCode===null){const stopped=new Promise<void>(accept=>child.once('exit',()=>accept()));child.kill();await stopped;}}
});
test.each(['checkout','deletion','stock','cart'] as const)('a publishing actor can append its audit while its %s waits for a resource lock',async kind=>{
 const f=await fixture();const pending:Promise<{ok:boolean;deadlock:boolean}>[]=[];
 if(kind==='stock')await db.roleAssignment.create({data:{userId:f.user.id,role:'Admin'}});
 const deletion=kind==='deletion'?(await f.repo.confirm(f.user.id,f.command),await requestData(f.user.id,'DELETE')):null;
 await db.$transaction(async tx=>{
  if(kind==='checkout')await tx.$queryRaw`SELECT id FROM "Narrative" WHERE id=${f.parent.id} FOR UPDATE`;
  else await tx.$queryRaw`SELECT id FROM "Product" WHERE id=${f.product.id} FOR UPDATE`;
  const operation=deletion?processDataRequest(deletion.id):kind==='stock'?cart.adjustStock(f.user.id,f.product.id,1,2,'شمارش هم‌زمان با انتشار'):kind==='cart'?cart.change(f.user.id,f.product.id,f.review.cartVersion,1):f.repo.confirm(f.user.id,f.command);
  pending.push(operation.then(()=>({ok:true,deadlock:false}),error=>({ok:false,deadlock:error instanceof Error&&error.message.includes('deadlock detected')})));
  const resource=kind==='checkout'?'%Narrative%':'%Product%';
  let waiting=false;for(let attempt=0;attempt<100;attempt++){const rows=await db.$queryRaw<{count:number}[]>`SELECT count(*)::int AS count FROM pg_stat_activity WHERE pid<>pg_backend_pid() AND wait_event_type='Lock' AND query LIKE ${resource} AND query LIKE '%FOR UPDATE%'`;if(rows[0].count){waiting=true;break;}await delay(20);}
  expect(waiting).toBe(true);
  // Real CMS publication appends an actor FK after locking its narrative.
  await tx.auditEvent.create({data:{actorId:f.user.id,action:'narrative.Published',resourceId:f.parent.id}});
 });
 expect(await pending[0]).toEqual({ok:true,deadlock:false});expect(await db.stock.findUnique({where:{productId:f.product.id}})).toMatchObject({reserved:kind==='checkout'?1:0,committed:0});
});
