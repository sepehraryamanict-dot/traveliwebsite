import {createHash} from 'node:crypto';
import {z} from 'zod';
import {canonicalJSON,partnerChannelInput} from '../domain/publication';
import {partnerId as idInput} from '../domain/validation';
import type {PerformanceCohort,EvidenceScope,PerformanceSource,PartnerPerformanceFacts} from './types';
const sourceInput=z.object({key:z.string().min(1).max(500),kind:z.enum(['DELIVERED_UNIT','DISPATCHED_UNIT','CANCELED_UNIT','PRODUCT_REVIEW','SERVICE_REPORT','RESOLVED_CASE_UNIT']),version:z.string().min(1).max(500),occurredAt:z.string().refine(s=>Number.isFinite(Date.parse(s))),score:z.number().int().min(1).max(5).optional(),onTime:z.boolean().nullable().optional()}).strict().superRefine((s,c)=>{if(['PRODUCT_REVIEW','SERVICE_REPORT'].includes(s.kind)&&s.score===undefined)c.addIssue({code:'custom',message:'Review score required'});});
export function derivePerformanceFacts(partnerId:string,cohort:PerformanceCohort,scope:EvidenceScope,from:Date,cutoff:Date,sources:PerformanceSource[]):PartnerPerformanceFacts{
 idInput.parse(partnerId);partnerChannelInput.parse(cohort);z.enum(['REAL','TEST_ONLY']).parse(scope);
 z.date().parse(from);z.date().parse(cutoff);if(from>cutoff)throw new Error('INVALID_WINDOW');
 const unique=new Map<string,PerformanceSource>();
 for(const raw of sources){const s=sourceInput.parse(raw),at=Date.parse(s.occurredAt);if(s.score===undefined)delete s.score;if(s.onTime===undefined)delete s.onTime;if(at<+from||at>+cutoff)continue;const previous=unique.get(s.key);if(previous&&canonicalJSON(previous)!==canonicalJSON(s))throw new Error('SOURCE_CONFLICT');unique.set(s.key,s);}
 const rows=[...unique.values()].sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
 const metric=(kind:PerformanceSource['kind'])=>{const scores=rows.filter(s=>s.kind===kind).map(s=>s.score!),sum=scores.reduce((a,b)=>a+b,0);return {count:scores.length,sum,average:scores.length?sum/scores.length:null};};
 const deliveries=rows.filter(s=>s.kind==='DELIVERED_UNIT'),dispatches=rows.filter(s=>s.kind==='DISPATCHED_UNIT');
 return {partnerId,cohort,scope,from:from.toISOString(),cutoff:cutoff.toISOString(),sourceDigest:createHash('sha256').update(canonicalJSON({partnerId,cohort,scope,from:from.toISOString(),cutoff:cutoff.toISOString(),rows})).digest('hex'),sourceManifest:rows,sourceCount:rows.length,deliveredUnits:deliveries.length,dispatchSampleUnits:dispatches.filter(s=>typeof s.onTime==='boolean').length,onTimeDispatchUnits:dispatches.filter(s=>s.onTime===true).length,canceledUnits:rows.filter(s=>s.kind==='CANCELED_UNIT').length,resolvedCaseUnits:rows.filter(s=>s.kind==='RESOLVED_CASE_UNIT').length,sellerFaultUnits:null,purchaseReviews:metric('PRODUCT_REVIEW'),currentServiceReports:{...metric('SERVICE_REPORT'),evidence:'UNVERIFIED_CURRENT_LISTING_REPORTS'},limitations:['SELLER_RESPONSIBILITY_NOT_ADJUDICATED',...(['TOURS','STAYS'].includes(cohort)?['NO_VERIFIED_BOOKING_SOURCE','SERVICE_REPORTS_DESCRIBE_CURRENT_TARGET_NOT_HISTORICAL_PARTNER']:[])]};
}
