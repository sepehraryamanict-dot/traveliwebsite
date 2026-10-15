import {expect,test} from 'vitest';
import {z} from 'zod';
import {DevelopmentCommercePolicy} from '../commerce/domain/pricing';
import {photoDefinition,photoConfirmCommand,photoQuote,photoDigest,photoTransition,canDownloadPhoto,assertPhotoRefund} from './commerce-domain';

const definition={title:'تصویر نمونه',description:'اصل نمونه برای آزمون خرید',licenseName:'مجوز غیرانحصاری آزمایشی',licenseVersion:'sample-v1',terms:'فقط فایل نمونهٔ محلی؛ هیچ حق استفادهٔ تجاری از تصویر واقعی اعطا نمی‌شود.',originalMediaId:'local-original-1',currency:'IRR',priceMinor:'1000000'};
test('photo quote uses exact shared money and binds original, published terms and revision',()=>{
 const quote=photoQuote('offer-1','revision-1',definition,new DevelopmentCommercePolicy('IRR',100n));
 expect(quote).toMatchObject({currency:'IRR',subtotalMinor:'1000000',taxMinor:'10000',shippingMinor:'0',amountMinor:'1010000',licenseType:'NON_EXCLUSIVE',deliveryPolicy:'PURCHASED_ORIGINAL'});
 expect(photoDigest(quote)).toMatch(/^[a-f0-9]{64}$/);
 for(const changed of [{...quote,revisionId:'revision-2'},{...quote,definition:{...quote.definition,terms:'محدودهٔ متفاوت استفادهٔ آزمایشی'}}])expect(photoDigest(changed)).not.toBe(photoDigest(quote));
 expect(photoDigest(photoQuote('offer-1','revision-1',{...definition},new DevelopmentCommercePolicy('IRR',100n)))).toBe(photoDigest(quote));
 const reordered={...Object.fromEntries(Object.entries(quote).reverse()),definition:Object.fromEntries(Object.entries(quote.definition).reverse())} as typeof quote;
 expect(photoDigest(reordered)).toBe(photoDigest(quote));
});
test('photo definitions and commands reject forged fields, fractional and foreign money or overflow',()=>{
 for(const priceMinor of ['0','01','1.2','-1','9223372036854775808'])expect(()=>photoDefinition.parse({...definition,priceMinor})).toThrow(z.ZodError);
 expect(()=>photoDefinition.parse({...definition,ownerId:'buyer'})).toThrow();
 expect(()=>photoConfirmCommand.parse({quoteDigest:'a'.repeat(64),idempotencyKey:'request-key-123456',amountMinor:'1'})).toThrow();
 expect(()=>photoQuote('o','r',{...definition,currency:'USD'},new DevelopmentCommercePolicy())).toThrow();
 expect(()=>photoQuote('o','r',{...definition,priceMinor:'9223372036854775807'},new DevelopmentCommercePolicy('IRR',100n))).toThrow();
 expect(()=>photoQuote('o','r',definition,new DevelopmentCommercePolicy('IRR',0n,1n))).toThrow('INVALID_POLICY');
});
test('published projection can be withdrawn during draft work, while archive requires withdrawal',()=>{
 expect(photoTransition('Draft','Unpublished',true)).toBe('Unpublished');
 expect(photoTransition('Review','Published',false)).toBe('Published');
 expect(()=>photoTransition('Draft','Published',false)).toThrow('INVALID_TRANSITION');
 expect(()=>photoTransition('Draft','Archived',true)).toThrow('INVALID_TRANSITION');
 expect(()=>photoTransition('Archived','Review',false)).toThrow('INVALID_TRANSITION');
});
test('membership viewing alone never grants original download; paid license is independent of membership',()=>{
 const right={userActive:true,ownerMatches:true,licenseStatus:'ACTIVE',orderStatus:'PAID',refundStatus:null,deliveryPolicy:'PURCHASED_ORIGINAL'};
 expect(canDownloadPhoto(right)).toBe(true);
 for(const changed of [{...right,licenseStatus:'NONE'},{...right,userActive:false},{...right,ownerMatches:false},{...right,orderStatus:'PENDING'},{...right,refundStatus:'APPROVED'},{...right,refundStatus:'REQUESTED'},{...right,refundStatus:'SUCCEEDED'},{...right,deliveryPolicy:'MEMBERSHIP_VIEW'}])expect(canDownloadPhoto(changed)).toBe(false);
 expect(canDownloadPhoto({...right,refundStatus:'REJECTED'})).toBe(true);
});
test('development photo refund permits full undownloaded payment or late compensation only',()=>{
 expect(()=>assertPhotoRefund({status:'PAID',paymentStatus:'PAID',firstDownloadedAt:null})).not.toThrow();
 expect(()=>assertPhotoRefund({status:'EXPIRED',paymentStatus:'REFUND_REQUIRED',firstDownloadedAt:null})).not.toThrow();
 expect(()=>assertPhotoRefund({status:'PAID',paymentStatus:'PAID',firstDownloadedAt:new Date()})).toThrow('REFUND_UNAVAILABLE');
 expect(()=>assertPhotoRefund({status:'PENDING',paymentStatus:'PENDING',firstDownloadedAt:null})).toThrow('REFUND_UNAVAILABLE');
});
