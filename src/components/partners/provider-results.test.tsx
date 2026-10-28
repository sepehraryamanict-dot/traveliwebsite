import {expect,test} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {ProviderResults} from './provider-results';
import type {ProviderResult} from '../../modules/partners/performance/public';
const result:ProviderResult={mode:'DISCOVERY',scope:'REAL',items:[],total:0,page:1,limit:6,policy:null};
test('embedded provider sections do not duplicate the existing storefront cooperation entry point',()=>{const html=renderToStaticMarkup(<ProviderResults result={result} cohort="TRAVEL_SHOP" showApplicationLink={false}/>);expect(html).not.toContain('/fa/partners/apply?channel=TRAVEL_SHOP');expect(html).toContain('/fa/partners?channel=TRAVEL_SHOP');});
test('no-policy discovery is labelled honestly and does not invent a top provider or score',()=>{
 const html=renderToStaticMarkup(<ProviderResults result={result} cohort="TRAVEL_SHOP"/>);expect(html).toContain('همکاران پذیرفته‌شده');expect(html).toContain('در حال ارزیابی');expect(html).not.toContain('برترین ارائه‌دهندگان');expect(html).not.toContain('امتیاز عملکرد:');expect(html).toContain('/fa/partners/apply?channel=TRAVEL_SHOP');
});
test('ranked output explains its policy, sample and test-only status, without an Eli badge or finance entitlement',()=>{
 const ranked:ProviderResult={...result,mode:'RANKED',scope:'TEST_ONLY',policy:{id:'policy-test',version:3,cutoff:'2026-10-28T00:00:00Z',windowMs:86400000,minimumDeliveredUnits:1,criteria:[{metric:'PURCHASE_REVIEW',weightBps:10000,minimumSamples:1}]},items:[{id:'supplier',businessName:'<script>wrong</script>',location:'ایران',href:'/fa/partners/supplier',score:{basisPoints:8750,position:1,deliveredUnits:2,reviewCount:1,dispatchSampleUnits:2,components:[{metric:'PURCHASE_REVIEW',numerator:3,denominator:4,weightBps:10000}]}}]};
 const html=renderToStaticMarkup(<ProviderResults result={ranked} cohort="TRAVEL_SHOP"/>);expect(html).toContain('برترین ارائه‌دهندگان');expect(html).toContain('آزمایشی؛ رتبه واقعی نیست');expect(html).toContain('policy-test');expect(html).toContain('نمونه');expect(html).toContain('/fa/partners/supplier');expect(html).not.toContain('<script>');expect(html).not.toContain('تأییدشده توسط الی');expect(html).not.toContain('واجد شرایط تسویه');
});
