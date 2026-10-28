import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {ProtectedOrders} from '../../src/modules/commerce/infrastructure/partner-orders';
import {PhysicalCheckoutRepository} from '../../src/modules/commerce/infrastructure/checkout';
import {LocalPaymentProvider} from '../../src/modules/payments/local';
import {localCommercePolicy} from '../../src/modules/commerce/domain/checkout';
import {key,protectedBuyerPolicy,protectedSupplier,testAddress} from './protected-fixture';
import {postLedgerTransaction,allocationBalances} from '../../src/modules/settlements/infrastructure/repository';
afterAll(()=>db.$disconnect());
test('only verified buyer payment creates a balanced immutable journal, exactly once',async()=>{
 const supplier=await protectedSupplier(),buyer=await protectedBuyerPolicy(),repo=new ProtectedOrders(db),lines=[{productId:supplier.product.id,quantity:1}],review=await repo.review(buyer.userId,lines,buyer.policyId),order=await repo.confirmProtectedOrder(buyer.userId,{lines,quoteDigest:review.digest,requestKey:key(),shipping:testAddress},buyer.policyId);
 const [schema]=await db.$queryRaw<{ready:boolean}[]>`SELECT to_regclass('"LedgerTransaction"') IS NOT NULL AS ready`;expect(schema.ready).toBe(true);
 expect(await db.$queryRaw`SELECT id FROM "LedgerTransaction" WHERE "orderId"=${order.id}`).toEqual([]);
 const provider=new LocalPaymentProvider('TEST_ONLY-financial-provider-secret-32-characters'),payment=provider.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:'IRR',outcome:'success'}),checkout=new PhysicalCheckoutRepository(db,localCommercePolicy());
 await expect(checkout.settle(provider,payment.body,'0'.repeat(64))).rejects.toThrow('FORBIDDEN');
 await Promise.all([checkout.settle(provider,payment.body,payment.signature),checkout.settle(provider,payment.body,payment.signature)]);
 const journals=await db.$queryRaw<{id:string;kind:string}[]>`SELECT id,kind FROM "LedgerTransaction" WHERE "orderId"=${order.id}`;expect(journals).toHaveLength(1);expect(journals[0].kind).toBe('PAYMENT_VERIFIED');
 const entries=await db.$queryRaw<{account:string;direction:string;amount:string}[]>`SELECT account,direction,"amountMinor"::text AS amount FROM "LedgerEntry" WHERE "transactionId"=${journals[0].id} ORDER BY account`;
 expect(entries).toEqual([{account:'FUNDS',direction:'DEBIT',amount:'116'},{account:'PARTNER_HELD',direction:'CREDIT',amount:'101'},{account:'PARTNER_RESERVE',direction:'CREDIT',amount:'5'},{account:'PLATFORM_SHARE',direction:'CREDIT',amount:'10'}]);
 await expect(db.$executeRaw`UPDATE "LedgerEntry" SET "amountMinor"=1 WHERE "transactionId"=${journals[0].id}`).rejects.toThrow('immutable');
 const [allocation]=await db.$queryRaw<{id:string}[]>`SELECT id FROM "SellerAllocation" WHERE "orderId"=${order.id}`,sourceKey='hold:'+key(),command={orderId:order.id,sourceKey,currency:'IRR',kind:'HOLD_PLACED' as const,paymentEventId:null};
 const movement=(value:string)=>[{allocationId:allocation.id,currency:'IRR',account:'PARTNER_HELD',direction:'DEBIT',amountMinor:value},{allocationId:allocation.id,currency:'IRR',account:'PARTNER_DISPUTED',direction:'CREDIT',amountMinor:value}];
 expect(await allocationBalances(db,supplier.owner.userId,allocation.id)).toEqual({allocationId:allocation.id,currency:'IRR',heldMinor:'101',reserveMinor:'5',disputedMinor:'0',availableMinor:'0',inflightMinor:'0',refundHeldMinor:'0',recoveryReceivableMinor:'0',paidMinor:'0'});
 await expect(allocationBalances(db,supplier.other.userId,allocation.id)).rejects.toThrow('NOT_FOUND');
 await expect(allocationBalances(db,supplier.admin.userId,allocation.id)).rejects.toThrow('NOT_FOUND');
 await expect(allocationBalances(db,buyer.userId,allocation.id)).rejects.toThrow('NOT_FOUND');
 const hold=await db.$transaction(tx=>postLedgerTransaction(tx,command,movement('40')));
 expect(await allocationBalances(db,supplier.owner.userId,allocation.id)).toMatchObject({heldMinor:'61',disputedMinor:'40',reserveMinor:'5'});
 expect(await db.$transaction(tx=>postLedgerTransaction(tx,command,movement('40')))).toMatchObject({id:hold.id,replayed:true});
 await expect(db.$transaction(tx=>postLedgerTransaction(tx,command,movement('41')))).rejects.toThrow('IDEMPOTENCY_CONFLICT');
 await expect(db.$transaction(tx=>postLedgerTransaction(tx,{...command,sourceKey:'overspend:'+key()},movement('80')))).rejects.toThrow('INSUFFICIENT_OBLIGATION');
 await expect(db.$transaction(tx=>postLedgerTransaction(tx,{...command,sourceKey:'invalid-recovery:'+key(),kind:'RECOVERY_RECOGNIZED'},[{allocationId:allocation.id,currency:'IRR',account:'PARTNER_HELD',direction:'DEBIT',amountMinor:'1'},{allocationId:allocation.id,currency:'IRR',account:'RECOVERY_RECEIVABLE',direction:'CREDIT',amountMinor:'1'}]))).rejects.toThrow('INSUFFICIENT_RECEIVABLE');
 await expect(db.$executeRaw`INSERT INTO "LedgerEntry" (id,"transactionId","orderId","allocationId",ordinal,account,direction,"amountMinor",currency) VALUES (${key()},${hold.id},${order.id},${allocation.id},100,'PARTNER_HELD','DEBIT',1,'IRR'),(${key()},${hold.id},${order.id},${allocation.id},101,'PARTNER_DISPUTED','CREDIT',1,'IRR')`).rejects.toThrow('LEDGER_SEALED');
 const concurrent=await Promise.allSettled([1,2].map(()=>db.$transaction(tx=>postLedgerTransaction(tx,{...command,sourceKey:'concurrent-hold:'+key()},movement('61')))));
 expect(concurrent.filter(r=>r.status==='fulfilled')).toHaveLength(1);
 const rejected=concurrent.find(r=>r.status==='rejected');expect(String(rejected?.status==='rejected'?rejected.reason:'')).toContain('INSUFFICIENT_OBLIGATION');
 expect(await allocationBalances(db,supplier.owner.userId,allocation.id)).toMatchObject({heldMinor:'0',disputedMinor:'101',reserveMinor:'5'});
 await db.$transaction(tx=>postLedgerTransaction(tx,{...command,sourceKey:'release:'+key(),kind:'HOLD_RELEASED'},[{allocationId:allocation.id,currency:'IRR',account:'PARTNER_DISPUTED',direction:'DEBIT',amountMinor:'101'},{allocationId:allocation.id,currency:'IRR',account:'PARTNER_HELD',direction:'CREDIT',amountMinor:'101'}]));
 expect(await allocationBalances(db,supplier.owner.userId,allocation.id)).toMatchObject({heldMinor:'101',disputedMinor:'0',reserveMinor:'5',paidMinor:'0'});
 await db.user.update({where:{id:supplier.owner.userId},data:{deletedAt:new Date()}});
 await expect(allocationBalances(db,supplier.owner.userId,allocation.id)).rejects.toThrow('NOT_FOUND');
});

test('one supplier obligation cannot be transferred to another supplier under a shared receipt',async()=>{
 const a=await protectedSupplier(),b=await protectedSupplier(),buyer=await protectedBuyerPolicy(),repo=new ProtectedOrders(db),lines=[{productId:a.product.id,quantity:1},{productId:b.product.id,quantity:1}],review=await repo.review(buyer.userId,lines,buyer.policyId),order=await repo.confirmProtectedOrder(buyer.userId,{lines,quoteDigest:review.digest,requestKey:key(),shipping:testAddress},buyer.policyId),provider=new LocalPaymentProvider('TEST_ONLY-provider-secret-at-least-32-characters'),payment=provider.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:'IRR',outcome:'success'});
 await new PhysicalCheckoutRepository(db,localCommercePolicy()).settle(provider,payment.body,payment.signature);
 const allocations=await db.$queryRaw<{id:string}[]>`SELECT id FROM "SellerAllocation" WHERE "orderId"=${order.id} ORDER BY id`;
 await expect(db.$transaction(tx=>postLedgerTransaction(tx,{orderId:order.id,sourceKey:'wrong-supplier:'+key(),currency:'IRR',kind:'HOLD_PLACED',paymentEventId:null},[{allocationId:allocations[0].id,currency:'IRR',account:'PARTNER_HELD',direction:'DEBIT',amountMinor:'1'},{allocationId:allocations[1].id,currency:'IRR',account:'PARTNER_DISPUTED',direction:'CREDIT',amountMinor:'1'}]))).rejects.toThrow('SUPPLIER_BOUNDARY_REQUIRED');
});

test('late verified payment after cancellation is held for buyer refund, never seller payout',async()=>{
 const supplier=await protectedSupplier(),buyer=await protectedBuyerPolicy(),repo=new ProtectedOrders(db),lines=[{productId:supplier.product.id,quantity:1}],review=await repo.review(buyer.userId,lines,buyer.policyId),order=await repo.confirmProtectedOrder(buyer.userId,{lines,quoteDigest:review.digest,requestKey:key(),shipping:testAddress},buyer.policyId),checkout=new PhysicalCheckoutRepository(db,localCommercePolicy());
 await checkout.cancel(buyer.userId,order.id);const provider=new LocalPaymentProvider('TEST_ONLY-financial-provider-secret-32-characters'),payment=provider.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:'IRR',outcome:'success'});await checkout.settle(provider,payment.body,payment.signature);
 const rows=await db.$queryRaw<{kind:string;account:string;amount:string}[]>`SELECT t.kind,e.account,e."amountMinor"::text AS amount FROM "LedgerTransaction" t JOIN "LedgerEntry" e ON e."transactionId"=t.id WHERE t."orderId"=${order.id} AND e.direction='CREDIT'`;
 expect(rows).toEqual([{kind:'PAYMENT_LATE',account:'REFUND_HELD',amount:'116'}]);expect(await db.stock.findUnique({where:{productId:supplier.product.id}})).toMatchObject({onHand:3,reserved:0,committed:0});
});
