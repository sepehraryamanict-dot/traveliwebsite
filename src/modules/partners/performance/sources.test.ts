import {expect,test} from 'vitest';
import {derivePerformanceFacts} from './sources';
import type {PerformanceSource} from './types';
const cutoff=new Date('2026-10-28T00:00:00Z');
const delivered:PerformanceSource={key:'delivery:line:0',kind:'DELIVERED_UNIT',version:'event1',occurredAt:'2026-10-27T00:00:00.000Z',onTime:true};
const dispatch:PerformanceSource={...delivered,key:'dispatch:line:0',kind:'DISPATCHED_UNIT'};
const review:PerformanceSource={key:'review:one',kind:'PRODUCT_REVIEW',version:'1',occurredAt:'2026-10-27T01:00:00.000Z',score:4};
const derive=(sources:PerformanceSource[])=>derivePerformanceFacts('partner','TRAVEL_SHOP','TEST_ONLY',new Date('2026-10-01'),cutoff,sources);
test('duplicate evidence does not double delivered units or independent purchase reviews',()=>{
 expect(derive([delivered,delivered,dispatch,dispatch,review,review])).toMatchObject({deliveredUnits:1,dispatchSampleUnits:1,onTimeDispatchUnits:1,purchaseReviews:{count:1,sum:4,average:4},sellerFaultUnits:null});
});
test('resolved refund does not erase delivery or its review and does not assign seller blame',()=>{
 expect(derive([delivered,review,{key:'case:one:line:0',kind:'RESOLVED_CASE_UNIT',version:'REFUND_SUCCEEDED:4',occurredAt:'2026-10-27T02:00:00.000Z'}])).toMatchObject({deliveredUnits:1,purchaseReviews:{count:1,average:4},resolvedCaseUnits:1,sellerFaultUnits:null});
});
test('unverified service reports and cancellations never become verified sales or purchase quality',()=>{
 expect(derive([{key:'report:one',kind:'SERVICE_REPORT',version:'1',occurredAt:'2026-10-27T00:00:00.000Z',score:5},{key:'cancel:line:0',kind:'CANCELED_UNIT',version:'case1',occurredAt:'2026-10-27T00:00:00.000Z'}])).toMatchObject({deliveredUnits:0,canceledUnits:1,purchaseReviews:{count:0,average:null},currentServiceReports:{count:1,average:5,evidence:'UNVERIFIED_CURRENT_LISTING_REPORTS'}});
});
test('cutoff and missing dispatch denominator do not invent rates',()=>{
 expect(derive([{...delivered,onTime:null},{...review,key:'future',occurredAt:'2026-10-29T00:00:00Z'},{...review,key:'old',occurredAt:'2026-09-01T00:00:00Z'}])).toMatchObject({deliveredUnits:1,dispatchSampleUnits:0,onTimeDispatchUnits:0,purchaseReviews:{count:0,average:null}});
});
test('digest is deterministic and changes when a review is removed or revised',()=>{
 const a=derive([delivered,review]);expect(derive([review,delivered]).sourceDigest).toBe(a.sourceDigest);
 expect(derive([delivered]).sourceDigest).not.toBe(a.sourceDigest);
 expect(derive([delivered,{...review,version:'2',score:2}]).sourceDigest).not.toBe(a.sourceDigest);
});
test('conflicting identities and malformed source values fail closed',()=>{
 expect(()=>derive([review,{...review,score:1}])).toThrow('SOURCE_CONFLICT');
 expect(()=>derive([{...review,score:6}])).toThrow();
 expect(()=>derive([{...delivered,occurredAt:'bad'}])).toThrow();
});
test('verified dispatch can enter the dispatch denominator before delivery, without becoming a sale',()=>{
 expect(derive([{key:'dispatch:line:0',kind:'DISPATCHED_UNIT',version:'carrier-event',occurredAt:'2026-10-27T00:00:00Z',onTime:false}])).toMatchObject({deliveredUnits:0,dispatchSampleUnits:1,onTimeDispatchUnits:0});
});
test('persisting a captured manifest as JSON preserves its digest and replayed facts',()=>{
 const raw=[{...delivered,score:undefined}],before=derive(raw);expect(derive(JSON.parse(JSON.stringify(raw))).sourceDigest).toBe(before.sourceDigest);
});
