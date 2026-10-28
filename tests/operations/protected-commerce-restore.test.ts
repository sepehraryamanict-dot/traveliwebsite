import {expect,test} from 'vitest';
import {PrismaClient} from '@prisma/client';
import {cpSync,mkdirSync,mkdtempSync} from 'node:fs';
import {resolve} from 'node:path';
import {tmpdir,arch,platform} from 'node:os';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {startTestDatabase} from '../integration/setup';
async function fingerprint(client:PrismaClient){
 const tables=await client.$queryRaw<{tablename:string}[]>`SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename`,result:Record<string,string>={};
 for(const {tablename}of tables){const rows=await client.$queryRawUnsafe(`SELECT to_jsonb(t)::text AS row FROM "${tablename.replaceAll('"','""')}" t ORDER BY to_jsonb(t)::text`);result[tablename]=createHash('sha256').update(JSON.stringify(rows)).digest('hex');}return result;
}
test('cold restore preserves protected cases and ambiguous bank receipt, then reconciles exactly once',async()=>{
 const cluster=await startTestDatabase();process.env.DATABASE_URL=cluster.url;
 const {db}=await import('../../src/lib/db'),{protectedSupplier,protectedBuyerPolicy,testAddress,key}=await import('../integration/protected-fixture');
 const {ProtectedOrders}=await import('../../src/modules/commerce/infrastructure/partner-orders'),{ProtectedCases}=await import('../../src/modules/commerce/infrastructure/returns'),{PhysicalCheckoutRepository}=await import('../../src/modules/commerce/infrastructure/checkout'),{localCommercePolicy}=await import('../../src/modules/commerce/domain/checkout'),{LocalPaymentProvider}=await import('../../src/modules/payments/local'),{FinanceAuthority}=await import('../../src/modules/settlements/infrastructure/finance-authority'),{RefundTransfers}=await import('../../src/modules/settlements/infrastructure/refund-transfers'),{LocalProtectedProvider}=await import('../../src/modules/settlements/infrastructure/local-provider');
 const native=process.env.TRAVELI_TEST_POSTGRES_BIN,bundled=native?null:await import(`@embedded-postgres/${platform()==='win32'?'windows':platform()}-${arch()}`),pgctl=native?resolve(native,platform()==='win32'?'pg_ctl.exe':'pg_ctl'):bundled!.pg_ctl;
 const root=resolve(tmpdir(),'traveli-protected-restore');mkdirSync(root,{recursive:true});const run=mkdtempSync(resolve(root,'run-')),backup=resolve(run,'backup'),restored=resolve(run,'restored');let sourceRunning=true,restoredRunning=false;
 try{
  const supplier=await protectedSupplier(),buyer=await protectedBuyerPolicy(),orders=new ProtectedOrders(db),lines=[{productId:supplier.product.id,quantity:1}],quote=await orders.review(buyer.userId,lines,buyer.policyId),order=await orders.confirmProtectedOrder(buyer.userId,{lines,quoteDigest:quote.digest,requestKey:key(),shipping:testAddress},buyer.policyId);
  const buyerBank=new LocalPaymentProvider('TEST_ONLY-restore-provider-secret-at-least-32-characters'),paid=buyerBank.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:'IRR',outcome:'success'});await new PhysicalCheckoutRepository(db,localCommercePolicy()).settle(buyerBank,paid.body,paid.signature);
  const [line]=await db.$queryRaw<{id:string}[]>`SELECT id FROM "SellerAllocationLine" WHERE "orderId"=${order.id}`;const options={eliUserId:supplier.eli.userId};await new FinanceAuthority(db,options).set(supplier.eli.userId,supplier.admin.userId,0,true,'مجوز مالی آزمون بازیابی',key());
  const cases=new ProtectedCases(db,options),issue=await cases.openDispute(buyer.userId,order.id,[{lineId:line.id,quantity:1}],'آزمون بازیابی حق خریدار',key()),accepted=await cases.decide(supplier.admin.userId,issue.id,1,'APPROVE','مصوب آزمون',key());await cases.requestRefund(supplier.admin.userId,issue.id,accepted.version,'بازپرداخت آزمون بازیابی',key());
  const [intent]=await db.$queryRaw<{id:string}[]>`SELECT id FROM "ProtectedRefundIntent" WHERE "caseId"=${issue.id}`,bank=new LocalProtectedProvider(db,'TEST_ONLY-restore-bank-secret-at-least-32-characters'),transferOptions={...options,providerName:bank.name},transfers=new RefundTransfers(db,transferOptions),job=await transfers.enqueue(supplier.admin.userId,intent.id,key());
  expect(await transfers.runOnce({name:bank.name,scope:bank.scope,request:async c=>{await bank.request(c);throw new Error('network lost after simulated bank accepted');},lookup:c=>bank.lookup(c),verify:(r,s)=>bank.verify(r,s)},job.id)).toEqual({status:'RECONCILIATION_REQUIRED'});
  const before=await fingerprint(db);await db.$disconnect();await cluster.stop();sourceRunning=false;
  cpSync(cluster.directory,backup,{recursive:true,errorOnExist:true,force:false});cpSync(backup,restored,{recursive:true,errorOnExist:true,force:false});const port=new URL(cluster.url).port;
  execFileSync(pgctl,['-D',restored,'-l',resolve(run,'restored.log'),'-o',`-p ${port} -h 127.0.0.1`,'-w','start'],{windowsHide:true,stdio:'ignore',timeout:30000});restoredRunning=true;
  expect((await db.$queryRaw<{data_directory:string}[]>`SHOW data_directory`)[0].data_directory.replaceAll('\\','/')).toBe(restored.replaceAll('\\','/'));expect(await fingerprint(db)).toEqual(before);
  const restarted=new RefundTransfers(db,{...transferOptions,clock:()=>new Date(Date.now()+2000)}),newBank=new LocalProtectedProvider(db,'TEST_ONLY-restore-bank-secret-at-least-32-characters');
  expect(await restarted.runOnce(newBank,job.id)).toEqual({status:'SUCCEEDED'});expect(await restarted.runOnce(newBank,job.id)).toEqual({status:'SUCCEEDED'});
  expect(await db.$queryRaw`SELECT count(*)::int AS count FROM "ProtectedLabReceipt" WHERE "jobId"=${job.id}`).toEqual([{count:1}]);expect(await db.$queryRaw`SELECT count(*)::int AS count FROM "LedgerTransaction" WHERE "orderId"=${order.id} AND kind='REFUND_SUCCEEDED'`).toEqual([{count:1}]);
  expect(await cases.read(buyer.userId,issue.id)).toMatchObject({state:'REFUNDED'});
 }finally{await db.$disconnect();if(restoredRunning)execFileSync(pgctl,['-D',restored,'-m','fast','-w','stop'],{windowsHide:true,stdio:'ignore',timeout:30000});if(sourceRunning)await cluster.stop();}
});
