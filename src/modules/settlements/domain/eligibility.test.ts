import {expect,test} from 'vitest';
import {payoutEligibility} from './eligibility';
const policy={currency:'IRR',feeBasisPoints:1000,taxBasisPoints:1000,shippingMinor:'7',discountMinor:'1',reserveBasisPoints:500,acceptanceMs:3600000,shipMs:86400000,objectionMs:3600000,returnWindowMs:86400000,reservationMs:900000,reserveReleaseMs:86400000,riskReleaseMs:86400000,returnWindowAnchor:'UNIT_DELIVERY',rounding:'LARGEST_REMAINDER',chargeAllocation:'PRO_RATA_SUBTOTAL',feeBase:'MERCHANDISE',taxBase:'SUBTOTAL',taxBeneficiary:'PARTNER',shippingBeneficiary:'PARTNER',discountBearer:'PARTNER',reserveBase:'MERCHANDISE',earlyPayout:false,refundTreatment:'FULL_ALLOCATED_UNIT_GROSS',recoverySource:'TEST_ONLY funded pool'};
const now='2026-10-26T12:00:00.000Z';
const facts={allocationId:'allocation-a',partnerId:'partner-a',currency:'IRR',requestedMinor:'40',heldMinor:'61',availableMinor:'0',paymentVerified:true,partnerActive:true,ownerActive:true,scope:'TEST_ONLY',destination:{partnerId:'partner-a',revisionId:'destination-1',active:true},carrierAcceptedAt:'2026-10-25T10:00:00.000Z',deliveredAt:'2026-10-26T10:00:00.000Z',qualification:null,coverage:null};

test('normal eligibility needs evidenced delivery and inspection, not an old order or tracking string',()=>{
 expect(payoutEligibility(facts,policy,{now,production:false,eliUserId:'eli-1'})).toEqual({eligible:true,route:'NORMAL',amountMinor:'40',blockers:[]});
 expect(payoutEligibility({...facts,deliveredAt:null},policy,{now,production:false,eliUserId:'eli-1'})).toMatchObject({eligible:false,blockers:['DELIVERY_REQUIRED']});
 expect(payoutEligibility({...facts,deliveredAt:'2026-10-26T11:30:00.000Z'},policy,{now,production:false,eliUserId:'eli-1'})).toMatchObject({eligible:false,blockers:['INSPECTION_PENDING']});
 expect(payoutEligibility({...facts,deliveredAt:'2026-10-27T10:00:00.000Z'},policy,{now,production:false,eliUserId:'eli-1'})).toMatchObject({eligible:false,blockers:['INVALID_DELIVERY_TIME']});
});

test('live funding, identity, destination and exact unheld balance are mandatory for every route',()=>{
 for(const [patch,blocker] of [[{paymentVerified:false},'VERIFIED_PAYMENT_REQUIRED'],[{partnerActive:false},'PARTNER_UNAVAILABLE'],[{ownerActive:false},'PARTNER_UNAVAILABLE'],[{destination:null},'DESTINATION_REQUIRED'],[{destination:{...facts.destination,partnerId:'partner-b'}},'DESTINATION_REQUIRED'],[{requestedMinor:'62'},'INSUFFICIENT_OBLIGATION']] as const){
  expect(payoutEligibility({...facts,...patch},policy,{now,production:false,eliUserId:'eli-1'})).toMatchObject({eligible:false,amountMinor:'0',blockers:expect.arrayContaining([blocker])});
 }
 expect(payoutEligibility(facts,policy,{now,production:true,eliUserId:'eli-1'})).toMatchObject({eligible:false,blockers:['TEST_POLICY_FORBIDDEN']});
 expect(()=>payoutEligibility({...facts,requestedMinor:'-1'},policy,{now,production:false,eliUserId:'eli-1'})).toThrow();
 expect(()=>payoutEligibility({...facts,heldMinor:'9223372036854775807',availableMinor:'1'},policy,{now,production:false,eliUserId:'eli-1'})).toThrow();
});

test('early payout requires active Eli qualification and independently funded coverage, never rank alone',()=>{
 const qualification={id:'q-1',version:1,partnerId:'partner-a',currency:'IRR',approvedById:'eli-1',approverActive:true,active:true,expiresAt:'2026-10-27T12:00:00.000Z',limitMinor:'100',committedMinor:'20'};
 const coverage={id:'risk-1',revisionId:'risk-revision-1',partnerId:'partner-a',currency:'IRR',scope:'TEST_ONLY',proofId:'verified-funding-1',fundedMinor:'100',committedMinor:'20',active:true,expiresAt:'2026-10-27T12:00:00.000Z',source:'TEST_ONLY funded pool'};
 const early={...facts,deliveredAt:null,qualification,coverage},p={...policy,earlyPayout:true},context={now,production:false,eliUserId:'eli-1'};
 expect(payoutEligibility(early,p,context)).toEqual({eligible:true,route:'EARLY',amountMinor:'40',blockers:[]});
 for(const [patch,blocker] of [[{qualification:null},'QUALIFICATION_REQUIRED'],[{qualification:{...qualification,expiresAt:now}},'QUALIFICATION_REQUIRED'],[{qualification:{...qualification,approvedById:'admin'}},'QUALIFICATION_REQUIRED'],[{qualification:{...qualification,committedMinor:'70'}},'QUALIFICATION_LIMIT'],[{coverage:null},'FUNDED_COVERAGE_REQUIRED'],[{coverage:{...coverage,fundedMinor:'59'}},'INSUFFICIENT_COVERAGE'],[{coverage:{...coverage,expiresAt:now}},'FUNDED_COVERAGE_REQUIRED'],[{coverage:{...coverage,partnerId:'partner-b'}},'FUNDED_COVERAGE_REQUIRED'],[{carrierAcceptedAt:null},'DISPATCH_REQUIRED']] as const){
  expect(payoutEligibility({...early,...patch},p,context)).toMatchObject({eligible:false,amountMinor:'0',blockers:expect.arrayContaining([blocker])});
 }
 expect(()=>payoutEligibility({...early,qualification:null,ranking:5},p,context)).toThrow();
});
