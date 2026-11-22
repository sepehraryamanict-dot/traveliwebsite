import {expect,test} from 'vitest';
import {checkoutCommand,shippingAddress,quoteDigest,requestDigest,localCommercePolicy} from './checkout';
import {quoteCart} from './pricing';
const address={recipient:'خریدار آزمون',phone:'09123456789',city:'تهران',address:'خیابان آزمون، پلاک یک',postalCode:'1234567890'};
const line={productId:'p',publishedRevisionId:'r',title:'کالا',sku:'SKU',currency:'IRR',unitPriceMinor:'100',quantity:2};
test('explicit shipping country is restricted to Iran without rewriting legacy addresses',()=>{
 expect(shippingAddress.parse({...address,countryCode:'IR'})).toMatchObject({countryCode:'IR'});
 expect(shippingAddress.safeParse({...address,countryCode:'TR'}).success).toBe(false);
 expect(shippingAddress.parse(address)).toEqual(address);
});
test('shipping input is bounded, normalized and rejects unknown financial fields',()=>{
 expect(shippingAddress.parse({...address,recipient:'  خریدار آزمون  '})).toEqual(address);
 for(const invalid of [{...address,amountMinor:'1'},{...address,phone:'x'},{...address,postalCode:'1'},{...address,address:'x'.repeat(501)},{...address,recipient:''}])expect(shippingAddress.safeParse(invalid).success).toBe(false);
});
test('checkout command accepts only a versioned review, address and bounded request key',()=>{
 const command={cartVersion:2,quoteDigest:'a'.repeat(64),idempotencyKey:'request-123456789',shipping:address};expect(checkoutCommand.parse(command)).toEqual(command);
 for(const value of [{...command,cartVersion:0},{...command,userId:'victim'},{...command,status:'PAID'},{...command,idempotencyKey:'x'},{...command,quoteDigest:'bad'}])expect(checkoutCommand.safeParse(value).success).toBe(false);
 expect(requestDigest(command)).not.toBe(requestDigest({...command,shipping:{...address,city:'شیراز'}}));
 expect(requestDigest(command)).toBe(requestDigest({...command,shipping:{postalCode:address.postalCode,address:address.address,city:address.city,phone:address.phone,recipient:address.recipient}}));
});
test('review digest binds exact prices, policy, revision and cart version',()=>{
 const policy=localCommercePolicy({currency:'IRR',taxBasisPoints:'1000',shippingMinor:'10'});const quote=quoteCart([line],policy);expect(quote).toMatchObject({subtotalMinor:'200',taxMinor:'20',shippingMinor:'10',amountMinor:'230'});
 const digest=quoteDigest(quote,2);expect(digest).toMatch(/^[a-f0-9]{64}$/);expect(quoteDigest(quote,3)).not.toBe(digest);expect(quoteDigest({...quote,amountMinor:'231'},2)).not.toBe(digest);expect(quoteDigest({...quote,lines:[{...quote.lines[0],publishedRevisionId:'changed'}]},2)).not.toBe(digest);
 for(const input of [{taxBasisPoints:'-1'},{taxBasisPoints:'10001'},{shippingMinor:'1.5'},{shippingMinor:'9223372036854775808'},{currency:'irr'}])expect(()=>localCommercePolicy(input)).toThrow();
});
