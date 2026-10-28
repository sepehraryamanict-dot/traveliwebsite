import {describe,expect,it} from 'vitest';
import {applicationInput,applicationPage} from './validation';
import {transitionSubmission} from './workflow';
import {assertPartnerPermission} from './authorization';

const base={businessName:'کارگاه ایران',contactName:'مسئول',contact:'seller@example.test',country:'ایران',province:'یزد',city:'یزد',description:'تولید محصولات دست‌ساز',links:['https://example.test'],agreementVersion:'partners-v1',contactPreference:'EMAIL',requestAssessment:true};
const goods={...base,kind:'GOODS',channels:['SOUVENIR_SHOP'],goods:{title:'گلدان',sku:'VASE-1',specifications:'سفال دست‌ساز',priceMinor:'150000',currency:'IRR',declaredStock:2,preparationDays:3,shippingTerms:'ارسال پستی',returnTerms:'نیازمند بررسی'}};

describe('partner application input',()=>{
 it('accepts typed goods and service channels without interpreting a request as approval',()=>{
  expect(applicationInput.parse(goods)).toMatchObject({kind:'GOODS',requestAssessment:true,goods:{priceMinor:'150000'}});
  expect(applicationInput.parse({...base,kind:'SERVICE',channels:['TOURS','STAYS'],service:{title:'خدمت سفر',location:'یزد',description:'اطلاعات خدمت',licenseInformation:'در انتظار بررسی',inquiryContact:'seller@example.test',capacityInformation:'استعلام'}})).toMatchObject({kind:'SERVICE',channels:['TOURS','STAYS']});
 });
 it.each([{ownerId:'another'},{state:'APPROVED'},{approvedById:'eli'},{unknown:1}])('rejects privilege injection and unknown fields %o',extra=>{
  expect(applicationInput.safeParse({...goods,...extra}).success).toBe(false);
 });
 it('rejects mixed subtypes, duplicate channels, unsafe links and invalid money',()=>{
  for(const extra of [{channels:['TOURS']},{channels:['JEWELI','JEWELI']},{service:{}},{links:['javascript:alert(1)']},{links:['https://user:pass@example.test']},{goods:{...goods.goods,priceMinor:'1.5'}},{goods:{...goods.goods,priceMinor:'9223372036854775808'}}])expect(applicationInput.safeParse({...goods,...extra}).success).toBe(false);
 });
 it('bounds list sizes and refuses malformed pages',()=>{
  expect(applicationPage.parse({})).toEqual({page:1,limit:24});
  expect(applicationPage.safeParse({limit:101}).success).toBe(false);
  expect(applicationPage.safeParse({page:-1}).success).toBe(false);
 });
});

describe('partner review workflow',()=>{
 it('requires review before an Eli decision and correction before resubmission',()=>{
  expect(transitionSubmission('DRAFT','SUBMIT')).toBe('SUBMITTED');
  expect(transitionSubmission('SUBMITTED','START_REVIEW')).toBe('IN_REVIEW');
  expect(transitionSubmission('IN_REVIEW','REQUEST_CHANGES')).toBe('NEEDS_CHANGES');
  expect(transitionSubmission('NEEDS_CHANGES','SAVE')).toBe('DRAFT');
  expect(transitionSubmission('IN_REVIEW','READY_FOR_ELI')).toBe('READY_FOR_ELI');
  expect(transitionSubmission('READY_FOR_ELI','APPROVE')).toBe('APPROVED');
  expect(()=>transitionSubmission('SUBMITTED','APPROVE')).toThrow('INVALID_TRANSITION');
  expect(()=>transitionSubmission('NEEDS_CHANGES','SUBMIT')).toThrow('INVALID_TRANSITION');
  expect(()=>transitionSubmission('APPROVED','SAVE')).toThrow('INVALID_TRANSITION');
  expect(()=>transitionSubmission('REJECTED','WITHDRAW')).toThrow('INVALID_TRANSITION');
 });
 it('does not trust generic admin privileges as Eli, and fails closed without Eli mapping',()=>{
  const admin={id:'admin',deletedAt:null,roles:[{role:'Super Admin'}]};
  expect(()=>assertPartnerPermission(admin,'ELI','owner','eli')).toThrow('ELI_APPROVAL_REQUIRED');
  expect(()=>assertPartnerPermission({...admin,id:'eli'},'ELI','owner',undefined)).toThrow('ELI_APPROVAL_REQUIRED');
  expect(()=>assertPartnerPermission({...admin,id:'eli',roles:[]},'ELI','owner','eli')).not.toThrow();
  expect(()=>assertPartnerPermission({...admin,id:'eli',deletedAt:new Date()},'ELI','owner','eli')).toThrow('AUTH_REQUIRED');
  expect(()=>assertPartnerPermission({id:'stranger',deletedAt:null,roles:[]},'OWNER','owner','eli')).toThrow('NOT_FOUND');
 });
});
