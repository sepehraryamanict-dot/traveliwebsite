export type PerformanceCohort='JEWELI'|'TRAVEL_SHOP'|'SOUVENIR_SHOP'|'TOURS'|'STAYS';
export type EvidenceScope='REAL'|'TEST_ONLY';
export type PerformanceSource={key:string;kind:'DELIVERED_UNIT'|'DISPATCHED_UNIT'|'CANCELED_UNIT'|'PRODUCT_REVIEW'|'SERVICE_REPORT'|'RESOLVED_CASE_UNIT';version:string;occurredAt:string;score?:number;onTime?:boolean|null};
export type ReviewMetric={count:number;sum:number;average:number|null};
export type PartnerPerformanceFacts={partnerId:string;cohort:PerformanceCohort;scope:EvidenceScope;from:string;cutoff:string;sourceDigest:string;sourceManifest:PerformanceSource[];sourceCount:number;deliveredUnits:number;dispatchSampleUnits:number;onTimeDispatchUnits:number;canceledUnits:number;resolvedCaseUnits:number;sellerFaultUnits:null;purchaseReviews:ReviewMetric;currentServiceReports:ReviewMetric&{evidence:'UNVERIFIED_CURRENT_LISTING_REPORTS'};limitations:string[]};
