import {z} from 'zod';
import {minor,amount,bounded} from './money';
const basis=z.number().int().min(0).max(10000),duration=z.number().int().positive().max(31_622_400_000);
/** No business defaults. Every field must come from an explicit policy revision. */
export const protectionPolicy=z.object({
 currency:z.string().regex(/^[A-Z]{3}$/),feeBasisPoints:basis,taxBasisPoints:basis,shippingMinor:minor,discountMinor:minor,reserveBasisPoints:basis,
 acceptanceMs:duration,shipMs:duration,objectionMs:duration,returnWindowMs:duration,reservationMs:duration,
 reserveReleaseMs:duration,riskReleaseMs:duration,returnWindowAnchor:z.literal('UNIT_DELIVERY'),
 rounding:z.literal('LARGEST_REMAINDER'),chargeAllocation:z.literal('PRO_RATA_SUBTOTAL'),feeBase:z.literal('MERCHANDISE'),taxBase:z.enum(['SUBTOTAL','DISCOUNTED_SUBTOTAL']),taxBeneficiary:z.enum(['PARTNER','PLATFORM']),shippingBeneficiary:z.enum(['PARTNER','PLATFORM']),discountBearer:z.enum(['PARTNER','PLATFORM']),reserveBase:z.enum(['MERCHANDISE','PARTNER_NET']),earlyPayout:z.boolean(),refundTreatment:z.literal('FULL_ALLOCATED_UNIT_GROSS'),recoverySource:z.string().trim().min(1).max(120)
}).strict();
export type ProtectionPolicy=z.infer<typeof protectionPolicy>;
const lines=z.array(z.object({id:z.string().min(1).max(120).regex(/^[a-zA-Z0-9_-]+$/),subtotalMinor:minor.refine(v=>BigInt(v)>0n)}).strict()).min(1).max(100).refine(rows=>new Set(rows.map(r=>r.id)).size===rows.length);
/** Integer largest-remainder; ties go to the lexically smaller immutable ID. */
export function apportion(total:bigint,weights:{id:string;weight:bigint}[]){
 bounded(total);const denominator=weights.reduce((sum,r)=>sum+r.weight,0n);
 if(!weights.length||denominator<=0n||weights.some(r=>r.weight<0n)||new Set(weights.map(r=>r.id)).size!==weights.length)throw new Error('INVALID_WEIGHTS');
 const portions=weights.map(r=>({id:r.id,part:total*r.weight/denominator,remainder:total*r.weight%denominator}));let left=total-portions.reduce((sum,r)=>sum+r.part,0n);
 const order=[...portions].sort((a,b)=>a.remainder===b.remainder?(a.id<b.id?-1:1):a.remainder>b.remainder?-1:1);
 for(const row of order){if(left===0n)break;row.part++;left--;}
 return new Map(portions.map(r=>[r.id,r.part]));
}
export function allocateQuote(input:unknown,definition:unknown){
 const p=protectionPolicy.parse(definition),rows=lines.parse(input).sort((a,b)=>a.id<b.id?-1:1),subtotal=bounded(rows.reduce((s,r)=>s+amount(r.subtotalMinor),0n));
 const discount=amount(p.discountMinor),shipping=amount(p.shippingMinor);if(discount>subtotal)throw new Error('INVALID_DISCOUNT');
 const tax=bounded((p.taxBase==='SUBTOTAL'?subtotal:subtotal-discount)*BigInt(p.taxBasisPoints)/10000n),total=bounded(subtotal-discount+tax+shipping),weights=rows.map(r=>({id:r.id,weight:amount(r.subtotalMinor)}));
 const taxes=apportion(tax,weights),shipments=apportion(shipping,weights),discounts=apportion(discount,weights);
 const allocations=rows.map(r=>{const sub=amount(r.subtotalMinor),t=taxes.get(r.id)!,s=shipments.get(r.id)!,d=discounts.get(r.id)!,gross=bounded(sub+t+s-d),fee=sub*BigInt(p.feeBasisPoints)/10000n;
  const partner=bounded(sub-(p.discountBearer==='PARTNER'?d:0n)+(p.taxBeneficiary==='PARTNER'?t:0n)+(p.shippingBeneficiary==='PARTNER'?s:0n)-fee),platform=bounded(gross-partner),reserve=bounded((p.reserveBase==='MERCHANDISE'?sub:partner)*BigInt(p.reserveBasisPoints)/10000n);if(reserve>partner)throw new Error('INVALID_RESERVE');
  return {id:r.id,subtotalMinor:sub.toString(),taxMinor:t.toString(),shippingMinor:s.toString(),discountMinor:d.toString(),amountMinor:gross.toString(),feeMinor:fee.toString(),reserveMinor:reserve.toString(),partnerMinor:partner.toString(),platformMinor:platform.toString()};});
 return {currency:p.currency,subtotalMinor:subtotal.toString(),taxMinor:tax.toString(),shippingMinor:shipping.toString(),discountMinor:discount.toString(),amountMinor:total.toString(),allocations};
}
