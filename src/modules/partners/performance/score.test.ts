import {expect,test} from 'vitest';
import {computePartnerRanking,orderRankings} from './score';
import {rankingPolicyInput} from './policy';
import {derivePerformanceFacts} from './sources';
import type {PartnerPerformanceFacts} from './types';
const end=new Date('2026-10-28T00:00:00Z'),start=new Date(+end-86400000);
const policy={scope:'TEST_ONLY',cohort:'TRAVEL_SHOP',windowMs:86400000,minimumDeliveredUnits:5,criteria:[{metric:'ON_TIME_DISPATCH',weightBps:6000,minimumSamples:5},{metric:'PURCHASE_REVIEW',weightBps:4000,minimumSamples:5}],ties:'PARTNER_ID_ASC',volume:'DISPLAY_ONLY',reviewWindow:'CURRENT_ELIGIBLE_REVISION'};
const facts=(input:Partial<PartnerPerformanceFacts>={})=>({...derivePerformanceFacts('supplier-b','TRAVEL_SHOP','TEST_ONLY',start,end,[]),deliveredUnits:10,dispatchSampleUnits:10,onTimeDispatchUnits:8,purchaseReviews:{count:5,sum:20,average:4},...input});
test('hand-calculated score is 7800 with separately explained dispatch and purchase evidence',()=>{
 expect(computePartnerRanking(facts(),policy)).toMatchObject({status:'ranked',scoreBps:7800,components:[{metric:'ON_TIME_DISPATCH',numerator:8,denominator:10,weightBps:6000},{metric:'PURCHASE_REVIEW',numerator:15,denominator:20,weightBps:4000}]});
});
test('no active policy, zero denominator, low sample and cross-cohort inputs cannot produce a winner',()=>{
 expect(computePartnerRanking(facts(),null)).toMatchObject({status:'unranked',reasons:['NO_ACTIVE_POLICY']});
 expect(computePartnerRanking(facts({purchaseReviews:{count:0,sum:0,average:null}}),policy)).toMatchObject({status:'unranked',reasons:expect.arrayContaining(['INSUFFICIENT_PURCHASE_REVIEW'])});
 expect(computePartnerRanking(facts({deliveredUnits:4}),policy)).toMatchObject({status:'unranked',reasons:expect.arrayContaining(['INSUFFICIENT_DELIVERY'])});
 expect(computePartnerRanking(facts({cohort:'STAYS'}),policy)).toMatchObject({status:'unranked',reasons:expect.arrayContaining(['COHORT_MISMATCH'])});
 expect(computePartnerRanking(facts({scope:'REAL'}),policy)).toMatchObject({status:'unranked',reasons:expect.arrayContaining(['SCOPE_MISMATCH'])});
});
test('volume, refund case counts and Eli-related limitations do not secretly modify quality',()=>{
 const result=computePartnerRanking(facts({deliveredUnits:1000000,canceledUnits:999,resolvedCaseUnits:999}),policy);expect(result).toMatchObject({status:'ranked',scoreBps:7800});
});
test('ties are deterministic before pagination, independent of supplied order and popularity',()=>{
 const a=computePartnerRanking(facts({partnerId:'supplier-a'}),policy),b=computePartnerRanking(facts(),policy);
 expect(orderRankings([b,a]).map(x=>x.partnerId)).toEqual(['supplier-a','supplier-b']);
});
test('invalid weights, duplicate criteria, unsupported volume inflation and invalid samples are rejected',()=>{
 expect(()=>rankingPolicyInput.parse({...policy,criteria:[policy.criteria[0]]})).toThrow();
 expect(()=>rankingPolicyInput.parse({...policy,criteria:[{...policy.criteria[0],weightBps:5000},{...policy.criteria[0],weightBps:5000}]})).toThrow();
 expect(()=>rankingPolicyInput.parse({...policy,volume:'BOOST'})).toThrow();
 expect(()=>computePartnerRanking(facts({dispatchSampleUnits:0,onTimeDispatchUnits:1}),policy)).toThrow('INVALID_FACTS');
});
test('service cohorts without booking evidence and incompatible source windows remain unranked',()=>{
 expect(computePartnerRanking(facts({cohort:'STAYS'}),{...policy,cohort:'STAYS'})).toMatchObject({status:'unranked',reasons:expect.arrayContaining(['VERIFIED_SERVICE_OPERATIONS_UNAVAILABLE'])});
 expect(computePartnerRanking(facts({from:'2026-01-01T00:00:00.000Z'}),policy)).toMatchObject({status:'unranked',reasons:expect.arrayContaining(['WINDOW_MISMATCH'])});
});
