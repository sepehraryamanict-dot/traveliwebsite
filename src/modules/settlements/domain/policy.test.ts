import {expect,test} from 'vitest';
import {protectionPolicy,allocateQuote} from './policy';
const policy={currency:'IRR',feeBasisPoints:1000,taxBasisPoints:1000,shippingMinor:'7',discountMinor:'1',reserveBasisPoints:500,acceptanceMs:3600000,shipMs:86400000,objectionMs:172800000,returnWindowMs:604800000,reservationMs:900000,reserveReleaseMs:604800000,riskReleaseMs:604800000,returnWindowAnchor:'UNIT_DELIVERY',rounding:'LARGEST_REMAINDER',chargeAllocation:'PRO_RATA_SUBTOTAL',feeBase:'MERCHANDISE',taxBase:'SUBTOTAL',taxBeneficiary:'PARTNER',shippingBeneficiary:'PARTNER',discountBearer:'PARTNER',reserveBase:'MERCHANDISE',earlyPayout:false,refundTreatment:'FULL_ALLOCATED_UNIT_GROSS',recoverySource:'TEST_FUNDED_POOL'};
test('reserve and risk maturity and per-unit return anchor require explicit policy fields without defaults',()=>{
 const complete={...policy,reserveReleaseMs:604800000,riskReleaseMs:604800000,returnWindowAnchor:'UNIT_DELIVERY'};expect(protectionPolicy.safeParse(complete).success).toBe(true);
 for(const field of ['reserveReleaseMs','riskReleaseMs','returnWindowAnchor']){const missing:Record<string,unknown>={...complete};delete missing[field];expect(protectionPolicy.safeParse(missing).success).toBe(false);}
});
test('missing business policy does not become implicit zero fees or deadlines',()=>{
 expect(()=>protectionPolicy.parse({...policy,feeBasisPoints:undefined})).toThrow();
 expect(()=>protectionPolicy.parse({...policy,objectionMs:undefined})).toThrow();
 expect(()=>protectionPolicy.parse({...policy,shippingMinor:'9223372036854775808'})).toThrow();
});

test('refund treatment cannot be inferred from the shipping or fee settings',()=>{
 const missing={...policy};Reflect.deleteProperty(missing,'refundTreatment');
 expect(()=>protectionPolicy.parse(missing)).toThrow();
});
test('two suppliers receive exact integer shares with deterministic remainder and no floating money',()=>{
 const q=allocateQuote([{id:'b',subtotalMinor:'101'},{id:'a',subtotalMinor:'100'}],policy);
 expect(q).toEqual({currency:'IRR',subtotalMinor:'201',taxMinor:'20',shippingMinor:'7',discountMinor:'1',amountMinor:'227',allocations:[{id:'a',subtotalMinor:'100',taxMinor:'10',shippingMinor:'3',discountMinor:'0',amountMinor:'113',feeMinor:'10',reserveMinor:'5',partnerMinor:'103',platformMinor:'10'},{id:'b',subtotalMinor:'101',taxMinor:'10',shippingMinor:'4',discountMinor:'1',amountMinor:'114',feeMinor:'10',reserveMinor:'5',partnerMinor:'104',platformMinor:'10'}]});
 expect(allocateQuote([{id:'a',subtotalMinor:'100'},{id:'b',subtotalMinor:'101'}],policy)).toEqual(q);
});
test('overflow, negative money, duplicate suppliers and excess discounts fail closed',()=>{
 for(const input of [[{id:'a',subtotalMinor:'-1'}],[{id:'a',subtotalMinor:'0'}],[{id:'a',subtotalMinor:'9223372036854775807'}],[{id:'a',subtotalMinor:'1'},{id:'a',subtotalMinor:'2'}]])expect(()=>allocateQuote(input,policy)).toThrow();
 expect(()=>allocateQuote([{id:'a',subtotalMinor:'1'}],{...policy,discountMinor:'2'})).toThrow();
});
