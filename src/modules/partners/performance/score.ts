import type {PartnerPerformanceFacts} from './types';
import {rankingPolicyInput} from './policy';
export type RankedPartner={partnerId:string;status:'ranked';scoreBps:number;components:{metric:string;numerator:number;denominator:number;weightBps:number}[]};
export type RankingResult=RankedPartner|{partnerId:string;status:'unranked';reasons:string[]};
export function computePartnerRanking(facts:PartnerPerformanceFacts,policy:unknown):RankingResult{
 if(policy===null)return {partnerId:facts.partnerId,status:'unranked',reasons:['NO_ACTIVE_POLICY']};
 const p=rankingPolicyInput.parse(policy),reasons:string[]=[],r=facts.purchaseReviews;
 const counts=[facts.deliveredUnits,facts.dispatchSampleUnits,facts.onTimeDispatchUnits,r.count,r.sum];
 if(counts.some(n=>!Number.isSafeInteger(n)||n<0)||facts.onTimeDispatchUnits>facts.dispatchSampleUnits||r.sum<r.count||r.sum>r.count*5)throw new Error('INVALID_FACTS');
 if(facts.cohort!==p.cohort)reasons.push('COHORT_MISMATCH');if(facts.scope!==p.scope)reasons.push('SCOPE_MISMATCH');
 const from=Date.parse(facts.from),cutoff=Date.parse(facts.cutoff);if(!Number.isFinite(from)||!Number.isFinite(cutoff))throw new Error('INVALID_FACTS');
 if(cutoff-from!==p.windowMs)reasons.push('WINDOW_MISMATCH');
 if(['TOURS','STAYS'].includes(p.cohort))reasons.push('VERIFIED_SERVICE_OPERATIONS_UNAVAILABLE');
 if(facts.deliveredUnits<p.minimumDeliveredUnits)reasons.push('INSUFFICIENT_DELIVERY');
 const components=p.criteria.map(c=>{
  const sample=c.metric==='PURCHASE_REVIEW'?r.count:facts.dispatchSampleUnits;
  if(sample===0||sample<c.minimumSamples)reasons.push('INSUFFICIENT_'+c.metric);
  return {metric:c.metric,numerator:c.metric==='PURCHASE_REVIEW'?r.sum-r.count:facts.onTimeDispatchUnits,denominator:c.metric==='PURCHASE_REVIEW'?r.count*4:facts.dispatchSampleUnits,weightBps:c.weightBps};
 });
 if(reasons.length)return {partnerId:facts.partnerId,status:'unranked',reasons};
 // Exact rational arithmetic; round only the final basis-point score, half up.
 let numerator=0n,denominator=1n;
 for(const c of components){const d=BigInt(c.denominator);numerator=numerator*d+BigInt(c.numerator)*BigInt(c.weightBps)*denominator;denominator*=d;}
 const scoreBps=Number((2n*numerator+denominator)/(2n*denominator));
 return {partnerId:facts.partnerId,status:'ranked',scoreBps,components};
}
export function orderRankings(input:RankingResult[]):RankedPartner[]{
 return input.filter((r):r is RankedPartner=>r.status==='ranked').sort((a,b)=>b.scoreBps-a.scoreBps||(a.partnerId<b.partnerId?-1:a.partnerId>b.partnerId?1:0));
}
