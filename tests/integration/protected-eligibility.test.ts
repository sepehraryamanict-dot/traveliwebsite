import {afterAll,expect,test} from 'vitest';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {db} from '../../src/lib/db';
import {ProtectedOrders} from '../../src/modules/commerce/infrastructure/partner-orders';
import {ProtectedShipments} from '../../src/modules/commerce/infrastructure/shipments';
import {PhysicalCheckoutRepository} from '../../src/modules/commerce/infrastructure/checkout';
import {LocalPaymentProvider} from '../../src/modules/payments/local';
import {localCommercePolicy} from '../../src/modules/commerce/domain/checkout';
import {SettlementEligibility} from '../../src/modules/settlements/infrastructure/eligibility';
import {allocationBalances,postLedgerTransaction} from '../../src/modules/settlements/infrastructure/repository';
import {key,protectedBuyerPolicy,protectedSupplier,testAddress,testProtectionPolicy} from './protected-fixture';

afterAll(()=>db.$disconnect());
const proofProvider={name:'TEST_ONLY-risk-provider',scope:'TEST_ONLY' as const,verify(raw:string,signature:string):unknown{
 const hash=createHmac('sha256','TEST_ONLY-risk-funding-secret').update(raw).digest('hex');
 if(!/^[a-f0-9]{64}$/.test(signature)||!timingSafeEqual(Buffer.from(hash),Buffer.from(signature)))throw new Error('FORBIDDEN');return JSON.parse(raw);
}};
const sign=(input:unknown)=>{const raw=JSON.stringify(input);return {raw,signature:createHmac('sha256','TEST_ONLY-risk-funding-secret').update(raw).digest('hex')};};
async function paid(s:Awaited<ReturnType<typeof protectedSupplier>>,buyer:Awaited<ReturnType<typeof protectedBuyerPolicy>>,clock:()=>Date){
 const repo=new ProtectedOrders(db,clock),lines=[{productId:s.product.id,quantity:1}],quote=await repo.review(buyer.userId,lines,buyer.policyId),order=await repo.confirmProtectedOrder(buyer.userId,{lines,quoteDigest:quote.digest,requestKey:key(),shipping:testAddress},buyer.policyId);
 const provider=new LocalPaymentProvider('TEST_ONLY-provider-secret-at-least-32-characters'),payment=provider.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:'IRR',outcome:'success'});await new PhysicalCheckoutRepository(db,localCommercePolicy(),clock).settle(provider,payment.body,payment.signature);
 const [a]=await db.$queryRaw<{id:string;version:number}[]>`SELECT id,version FROM "SellerAllocation" WHERE "orderId"=${order.id}`;
 return {order,allocation:a};
}
async function dispatch(s:Awaited<ReturnType<typeof protectedSupplier>>,a:{id:string;version:number},clock:()=>Date,delivered=false){
 const shipments=new ProtectedShipments(db,{clock}),accepted=await shipments.acceptAllocation(s.owner.userId,a.id,a.version,key());
 const [line]=await db.$queryRaw<{id:string}[]>`SELECT id FROM "SellerAllocationLine" WHERE "allocationId"=${a.id}`;
 const shipment=await shipments.submitTracking(s.owner.userId,a.id,accepted.version,{carrier:'TEST_ONLY carrier',tracking:'TRACK-'+key(),lines:[{id:line.id,quantity:1}]},key());
 const acceptedProof=await shipments.reviewCarrierEvidence(s.admin.userId,shipment.id,1,{kind:'CARRIER_ACCEPTED',proof:'TEST_ONLY carrier acceptance reviewed'},key());
 if(delivered){if(!('version' in acceptedProof))throw new Error('Unexpected fixture replay');await shipments.reviewCarrierEvidence(s.admin.userId,shipment.id,acceptedProof.version,{kind:'DELIVERED',proof:'TEST_ONLY delivery evidence reviewed'},key());}
}
const destination={scope:'TEST_ONLY',currency:'IRR',providerRef:'TEST_ONLY-destination-reference',maskedLabel:'مقصد پرداخت آزمایشی'};

test('authoritative normal release needs current destination, actual delivery and exact unheld money',async()=>{
 const s=await protectedSupplier(),buyer=await protectedBuyerPolicy();let now=new Date('2026-10-26T10:00:00Z');const clock=()=>now,service=new SettlementEligibility(db,{eliUserId:s.eli.userId,clock}),{allocation:a}=await paid(s,buyer,clock);
 await expect(service.setDestination(s.admin.userId,s.profile.id,0,destination,key())).rejects.toThrow('ELI_APPROVAL_REQUIRED');
 await expect(service.read(s.other.userId,a.id,'40')).rejects.toThrow('NOT_FOUND');
 expect(await service.read(s.owner.userId,a.id,'40')).toMatchObject({eligible:false,blockers:expect.arrayContaining(['DESTINATION_REQUIRED','DELIVERY_REQUIRED'])});
 const target=await service.setDestination(s.eli.userId,s.profile.id,0,destination,key());expect(target.version).toBe(1);
 await dispatch(s,a,clock,true);now=new Date(+now+3600001);
 expect(await service.read(s.owner.userId,a.id,'40')).toMatchObject({eligible:true,route:'NORMAL',amountMinor:'40'});
 const [current]=await db.$queryRaw<{version:number}[]>`SELECT version FROM "SellerAllocation" WHERE id=${a.id}`,releaseKey=key();
 const release=await service.releaseAvailable(s.eli.userId,a.id,current.version,'40',releaseKey);
 expect(await service.releaseAvailable(s.eli.userId,a.id,current.version,'40',releaseKey)).toEqual(release);
 expect(await allocationBalances(db,s.owner.userId,a.id)).toMatchObject({heldMinor:'61',availableMinor:'40',reserveMinor:'5'});
 await db.$transaction(async tx=>postLedgerTransaction(tx,{orderId:(await tx.$queryRaw<{orderId:string}[]>`SELECT "orderId" FROM "SellerAllocation" WHERE id=${a.id}`)[0].orderId,sourceKey:'dispute:'+key(),currency:'IRR',kind:'HOLD_PLACED',paymentEventId:null},[{allocationId:a.id,currency:'IRR',account:'PARTNER_AVAILABLE',direction:'DEBIT',amountMinor:'40'},{allocationId:a.id,currency:'IRR',account:'PARTNER_DISPUTED',direction:'CREDIT',amountMinor:'40'}]));
 expect(await service.read(s.owner.userId,a.id,'62')).toMatchObject({eligible:false,blockers:expect.arrayContaining(['INSUFFICIENT_OBLIGATION'])});
 await db.user.update({where:{id:s.owner.userId},data:{deletedAt:now}});
 await expect(service.read(s.owner.userId,a.id,'1')).rejects.toThrow('AUTH_REQUIRED');
 expect(await service.read(s.eli.userId,a.id,'1')).toMatchObject({eligible:false,blockers:expect.arrayContaining(['PARTNER_UNAVAILABLE'])});
});

test('audited early qualification requires verified coverage and cannot overbook capacity across orders',async()=>{
 const s=await protectedSupplier(),buyer=await protectedBuyerPolicy({...testProtectionPolicy,earlyPayout:true});let now=new Date('2026-10-26T10:00:00Z');const clock=()=>now,service=new SettlementEligibility(db,{eliUserId:s.eli.userId,clock}),first=await paid(s,buyer,clock),second=await paid(s,buyer,clock);
 await service.setDestination(s.eli.userId,s.profile.id,0,destination,key());
 await service.qualify(s.eli.userId,s.profile.id,1,{policyRevisionId:buyer.policyId,limitMinor:'60',expiresAt:'2026-10-27T10:00:00.000Z',reason:'سقف صرفاً آزمایشی و مصوب'},key());
 const funding=sign({eventId:key(),partnerId:s.profile.id,policyRevisionId:buyer.policyId,currency:'IRR',amountMinor:'20',source:testProtectionPolicy.recoverySource,expiresAt:'2026-10-27T10:00:00.000Z',occurredAt:now.toISOString(),outcome:'success'});
 await expect(service.recordCoverage(s.eli.userId,proofProvider,funding.raw,'0'.repeat(64),key())).rejects.toThrow('FORBIDDEN');
 const fundingKey=key(),receipt=await service.recordCoverage(s.eli.userId,proofProvider,funding.raw,funding.signature,fundingKey);
 expect(await service.recordCoverage(s.eli.userId,proofProvider,funding.raw,funding.signature,fundingKey)).toEqual(receipt);
 await dispatch(s,first.allocation,clock);await dispatch(s,second.allocation,clock);
 expect(await service.read(s.owner.userId,first.allocation.id,'40')).toMatchObject({eligible:false,blockers:expect.arrayContaining(['INSUFFICIENT_COVERAGE'])});
 const sufficient=sign({...JSON.parse(funding.raw),eventId:key(),amountMinor:'100'});await service.recordCoverage(s.eli.userId,proofProvider,sufficient.raw,sufficient.signature,key());
 expect(await service.read(s.owner.userId,first.allocation.id,'40')).toMatchObject({eligible:true,route:'EARLY'});
 const allocations=await db.$queryRaw<{id:string;version:number}[]>`SELECT id,version FROM "SellerAllocation" WHERE id IN (${first.allocation.id},${second.allocation.id}) ORDER BY id`;
 const results=await Promise.allSettled(allocations.map(a=>service.releaseAvailable(s.eli.userId,a.id,a.version,'40',key())));
 expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);expect(results.filter(r=>r.status==='rejected')).toHaveLength(1);
 const winner=allocations[results.findIndex(r=>r.status==='fulfilled')];
 expect(await service.read(s.owner.userId,winner.id,'40')).toMatchObject({eligible:true,route:'EARLY',amountMinor:'40'});
 const loser=allocations[results.findIndex(r=>r.status==='rejected')];
 await expect(db.$transaction(async tx=>{
  const [a]=await tx.$queryRaw<{orderId:string}[]>`SELECT "orderId" FROM "SellerAllocation" WHERE id=${loser.id}`;
  const journal=await postLedgerTransaction(tx,{orderId:a.orderId,sourceKey:'capacity-bypass:'+key(),currency:'IRR',kind:'AVAILABLE_RELEASED',paymentEventId:null},[{allocationId:loser.id,currency:'IRR',account:'PARTNER_HELD',direction:'DEBIT',amountMinor:'40'},{allocationId:loser.id,currency:'IRR',account:'PARTNER_AVAILABLE',direction:'CREDIT',amountMinor:'40'}]);
  const [ctl]=await tx.$queryRaw<{qualificationId:string;coverageId:string}[]>`SELECT "qualificationId","coverageId" FROM "SettlementControl" WHERE "partnerId"=${s.profile.id}`;
  await tx.$executeRaw`INSERT INTO "SettlementRiskReservation" (id,"partnerId","allocationId","qualificationId","coverageId","journalId",currency,"amountMinor") VALUES (${key()},${s.profile.id},${loser.id},${ctl.qualificationId},${ctl.coverageId},${journal.id},'IRR',40)`;
 })).rejects.toThrow('RISK_CAPACITY_EXCEEDED');
 expect(await allocationBalances(db,s.owner.userId,loser.id)).toMatchObject({heldMinor:'101',availableMinor:'0'});
 const [reserved]=await db.$queryRaw<{amount:string}[]>`SELECT sum("amountMinor")::text AS amount FROM "SettlementRiskReservation" WHERE "partnerId"=${s.profile.id} AND state='ACTIVE'`;expect(reserved.amount).toBe('40');
 await expect(db.$executeRaw`UPDATE "SettlementCoverageReceipt" SET "amountMinor"=1000 WHERE id=${receipt.id}`).rejects.toThrow('immutable');
 now=new Date('2026-10-27T10:00:00Z');
 expect(await service.read(s.owner.userId,first.allocation.id,'1')).toMatchObject({eligible:false,blockers:expect.arrayContaining(['QUALIFICATION_REQUIRED','FUNDED_COVERAGE_REQUIRED'])});
});
