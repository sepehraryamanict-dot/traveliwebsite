import {createHash} from 'node:crypto';
import {z} from 'zod';
import {DevelopmentCommercePolicy,type quoteCart} from './pricing';

export const shippingAddress=z.object({
 countryCode:z.literal('IR').optional(),
 recipient:z.string().trim().min(2).max(120),
 phone:z.string().trim().regex(/^\+?[0-9]{8,15}$/),
 city:z.string().trim().min(2).max(100),
 address:z.string().trim().min(10).max(500),
 postalCode:z.string().trim().regex(/^[0-9]{10}$/),
}).strict();
export const checkoutCommand=z.object({
 cartVersion:z.number().int().min(1).max(2147483646),
 quoteDigest:z.string().regex(/^[a-f0-9]{64}$/),
 idempotencyKey:z.string().min(16).max(100).regex(/^[a-zA-Z0-9_-]+$/),
 shipping:shippingAddress,
}).strict();
export type CheckoutCommand=z.infer<typeof checkoutCommand>;
export type CheckoutQuote=ReturnType<typeof quoteCart>;
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function quoteDigest(quote:CheckoutQuote,cartVersion:number){return hash({cartVersion,quote});}
export function requestDigest(input:CheckoutCommand){return hash(checkoutCommand.parse(input));}
export function localCommercePolicy(input:{currency?:string;taxBasisPoints?:string;shippingMinor?:string}={}){
 const parsed=z.object({currency:z.string().regex(/^[A-Z]{3}$/).default('IRR'),taxBasisPoints:z.string().max(5).regex(/^(0|[1-9]\d*)$/).refine(v=>Number(v)<=10000).default('0'),shippingMinor:z.string().max(19).regex(/^(0|[1-9]\d*)$/).refine(v=>/^(0|[1-9]\d*)$/.test(v)&&BigInt(v)<=9223372036854775807n).default('0')}).strict().parse(input);
 return new DevelopmentCommercePolicy(parsed.currency,BigInt(parsed.taxBasisPoints),BigInt(parsed.shippingMinor));
}
