import {expect,test} from 'vitest';
import {ZodError} from 'zod';
import {parseCartItems} from './cart';
import {quoteCart,DevelopmentCommercePolicy,type CommerceFinancialPolicy} from './pricing';
import {reservationDecision} from './inventory';
import {fulfillmentTransition} from './fulfillment';
const line=(productId='product',unitPriceMinor='9007199254740993',quantity=2)=>({productId,publishedRevisionId:`revision-${productId}`,title:'محصول تأییدشده',sku:`SKU-${productId}`,currency:'IRR',unitPriceMinor,quantity});
test('cart rejects forged financial fields, duplicates, fractional/coerced/unbounded quantities and oversized input',()=>{
 expect(parseCartItems([])).toEqual([]);expect(parseCartItems([{productId:'product',quantity:1}])).toEqual([{productId:'product',quantity:1}]);
 for(const quantity of [0,-1,1.5,'2',100,NaN,Infinity])expect(()=>parseCartItems([{productId:'product',quantity}])).toThrow();
 for(const field of ['priceMinor','amountMinor','currency','role'])expect(()=>parseCartItems([{productId:'product',quantity:1,[field]:'forged'}])).toThrow();
 expect(()=>parseCartItems([{productId:'same',quantity:1},{productId:'same',quantity:2}])).toThrow();expect(()=>parseCartItems(Array.from({length:21},(_,i)=>({productId:`p${i}`,quantity:1})))).toThrow();expect(()=>parseCartItems([{productId:'x'.repeat(121),quantity:1}])).toThrow();
});
test('server quote preserves exact large integer and approved revision snapshots as JSON-safe strings',()=>{
 const quote=quoteCart([line()],new DevelopmentCommercePolicy());expect(quote.amountMinor).toBe('18014398509481986');expect(quote.subtotalMinor).toBe('18014398509481986');expect(quote.lines[0]).toMatchObject({publishedRevisionId:'revision-product',title:'محصول تأییدشده',sku:'SKU-product',quantity:2,unitPriceMinor:'9007199254740993',lineTotalMinor:'18014398509481986'});expect(()=>JSON.stringify(quote)).not.toThrow();expect(quote.policyVersion).toBe('development-commerce-v1');
});
test('quote rejects empty, duplicate, unapproved-shaped and mixed-currency financial inputs',()=>{
 const policy=new DevelopmentCommercePolicy();expect(()=>quoteCart([],policy)).toThrow();expect(()=>quoteCart([line(),line()],policy)).toThrow();expect(()=>quoteCart([{...line(),publishedRevisionId:''}],policy)).toThrow();expect(()=>quoteCart([{...line(),currency:'USD'}],policy)).toThrow('CURRENCY_MISMATCH');
 for(const unitPriceMinor of ['0','-1','1.5','01','9223372036854775808',1.5])expect(()=>quoteCart([{...line(),unitPriceMinor}],policy)).toThrow();
});
test('line, subtotal and final policy overflow fail closed',()=>{
 const maximum='9223372036854775807';expect(()=>quoteCart([line('product',maximum,2)],new DevelopmentCommercePolicy())).toThrow('INVALID_MONEY');expect(()=>quoteCart([line('first',maximum,1),line('second',maximum,1)],new DevelopmentCommercePolicy())).toThrow('INVALID_MONEY');expect(()=>quoteCart([line('product',maximum,1)],new DevelopmentCommercePolicy('IRR',0n,1n))).toThrow('INVALID_MONEY');
});
test('malformed and oversized price strings return controlled validation errors before bigint parsing',()=>{
 for(const unitPriceMinor of ['1.5','-1','1e99','bad','9'.repeat(100)])expect(()=>quoteCart([{...line(),unitPriceMinor}],new DevelopmentCommercePolicy())).toThrow(ZodError);
});
test('an inconsistent or invalid policy cannot invent a subtotal, negative fees or financial total',()=>{
 const policy=new DevelopmentCommercePolicy();const bad=(quote:ReturnType<CommerceFinancialPolicy['quote']>):CommerceFinancialPolicy=>({settlementCurrency:'IRR',version:'test-policy',refundRule:policy.refundRule,invoiceRule:policy.invoiceRule,quote:()=>quote});
 for(const quote of [{subtotalMinor:101n,taxMinor:0n,shippingMinor:0n,amountMinor:101n},{subtotalMinor:100n,taxMinor:-1n,shippingMinor:0n,amountMinor:99n},{subtotalMinor:100n,taxMinor:0n,shippingMinor:-1n,amountMinor:99n},{subtotalMinor:100n,taxMinor:1n,shippingMinor:2n,amountMinor:100n}])expect(()=>quoteCart([line('product','100',1)],bad(quote))).toThrow();
});
test('development-only tax/shipping adapter uses exact configured policy and rejects invalid configuration',()=>{
 const policy=new DevelopmentCommercePolicy('IRR',500n,20n);expect(quoteCart([line('product','101',1)],policy)).toMatchObject({subtotalMinor:'101',taxMinor:'5',shippingMinor:'20',amountMinor:'126'});expect(()=>new DevelopmentCommercePolicy('IRR',10001n)).toThrow();expect(()=>new DevelopmentCommercePolicy('IRR',-1n)).toThrow();expect(()=>new DevelopmentCommercePolicy('IRR',0n,-1n)).toThrow();expect(()=>new DevelopmentCommercePolicy('irr')).toThrow();
});
test('expiry boundary and released allocations never commit stock on late success; repetitions do not downgrade',()=>{
 const expiry=new Date('2026-10-14T12:00:00Z');const before=new Date(expiry.getTime()-1);
 expect(reservationDecision('RESERVED',expiry,before,'success')).toBe('COMMIT');expect(reservationDecision('RESERVED',expiry,expiry,'success')).toBe('REFUND_REQUIRED');expect(reservationDecision('RELEASED',expiry,before,'success')).toBe('REFUND_REQUIRED');expect(reservationDecision('RESERVED',expiry,before,'failed')).toBe('RELEASE');expect(reservationDecision('RESERVED',expiry,expiry,'expired')).toBe('RELEASE');expect(reservationDecision('COMMITTED',expiry,expiry,'success')).toBe('NOOP');expect(reservationDecision('RELEASED',expiry,expiry,'failed')).toBe('NOOP');expect(reservationDecision('RELEASED',expiry,expiry,'expired')).toBe('NOOP');expect(()=>reservationDecision('COMMITTED',expiry,expiry,'failed')).toThrow('INVALID_TRANSITION');
});
test('invalid clocks and premature expiry do not produce allocation decisions',()=>{
 const expiry=new Date('2026-10-14T12:00:00Z');expect(()=>reservationDecision('RESERVED',expiry,new Date(expiry.getTime()-1),'expired')).toThrow('INVALID_TRANSITION');expect(()=>reservationDecision('RESERVED',new Date(NaN),expiry,'success')).toThrow();expect(()=>reservationDecision('RESERVED',expiry,new Date(NaN),'success')).toThrow();
});
test('operational fulfillment cannot mark unpaid orders paid, skip stages, downgrade or perform refunds',()=>{
 for(const [current,next] of [['PAID','PROCESSING'],['PROCESSING','PACKED'],['PACKED','SHIPPED'],['SHIPPED','DELIVERED'],['DELIVERED','COMPLETED']])expect(fulfillmentTransition(current,next)).toBe(next);
 for(const [current,next] of [['PENDING','PAID'],['PAID','SHIPPED'],['SHIPPED','PROCESSING'],['PAID','REFUNDED'],['PAID','CANCELLED'],['COMPLETED','PROCESSING'],['UNKNOWN','PROCESSING']])expect(()=>fulfillmentTransition(current,next)).toThrow('INVALID_TRANSITION');
});
