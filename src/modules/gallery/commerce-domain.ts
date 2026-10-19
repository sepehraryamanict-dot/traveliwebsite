import {createHash} from 'node:crypto';
import {z} from 'zod';
import {money} from '../payments/money';
import {quoteSubtotal,type CommerceFinancialPolicy} from '../commerce/domain/pricing';

const reference=z.string().min(1).max(120);
export const photoDefinition=z.object({
 title:z.string().trim().min(1).max(180),description:z.string().trim().min(1).max(3000),
 licenseName:z.string().trim().min(1).max(120),licenseVersion:z.string().min(1).max(80).regex(/^[a-zA-Z0-9._-]+$/),
 terms:z.string().trim().min(20).max(5000),originalMediaId:reference,
 currency:z.string().regex(/^[A-Z]{3}$/),priceMinor:z.string().max(19).regex(/^[1-9]\d*$/).refine(value=>value.length<=19&&/^[1-9]\d*$/.test(value)&&BigInt(value)<=9223372036854775807n),
}).strict();
export type PhotoDefinition=z.infer<typeof photoDefinition>;
export const photoConfirmCommand=z.object({quoteDigest:z.string().regex(/^[a-f0-9]{64}$/),idempotencyKey:z.string().min(16).max(100)}).strict();
export const photoMoveCommand=z.object({expectedVersion:z.number().int().min(1).max(2147483646),next:z.enum(['Draft','Review','Published','Unpublished','Archived']),reason:z.string().trim().min(5).max(500)}).strict();
export function photoQuote(offerId:string,revisionId:string,input:unknown,policy:CommerceFinancialPolicy){
 const definition=photoDefinition.parse(input);const subtotal=money(definition.priceMinor,definition.currency,policy.settlementCurrency);
 const totals=quoteSubtotal(subtotal,policy);if(totals.shippingMinor!=='0')throw new Error('INVALID_POLICY');
 return {offerId:reference.parse(offerId),revisionId:reference.parse(revisionId),definition,licenseType:'NON_EXCLUSIVE' as const,deliveryPolicy:'PURCHASED_ORIGINAL' as const,...totals};
}
export type PhotoQuote=ReturnType<typeof photoQuote>;
function canonical(value:unknown):unknown{
 if(Array.isArray(value))return value.map(canonical);
 if(value!==null&&typeof value==='object')return Object.fromEntries(Object.entries(value).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([key,entry])=>[key,canonical(entry)]));
 return value;
}
export function photoDigest(quote:PhotoQuote){return createHash('sha256').update(JSON.stringify(canonical(quote))).digest('hex');}
export function photoTransition(current:string,next:string,hasPublished:boolean){
 if(next==='Unpublished'&&hasPublished&&current!=='Archived')return next;
 if(next==='Archived'&&hasPublished)throw new Error('INVALID_TRANSITION');
 const transitions:Record<string,string[]>={Draft:['Review','Archived'],Review:['Draft','Published'],Published:[],Unpublished:['Review','Archived'],Archived:[]};
 if(!transitions[current]?.includes(next))throw new Error('INVALID_TRANSITION');return next;
}
export function canDownloadPhoto(input:{userActive:boolean;ownerMatches:boolean;licenseStatus:string;orderStatus:string;refundStatus:string|null;deliveryPolicy:string}){
 return input.userActive&&input.ownerMatches&&input.licenseStatus==='ACTIVE'&&input.orderStatus==='PAID'&&input.deliveryPolicy==='PURCHASED_ORIGINAL'&&(input.refundStatus===null||input.refundStatus==='REJECTED');
}
export function assertPhotoRefund(input:{status:string;paymentStatus:string;firstDownloadedAt:Date|null}){
 if(input.firstDownloadedAt||(input.paymentStatus!=='REFUND_REQUIRED'&&!(input.status==='PAID'&&input.paymentStatus==='PAID')))throw new Error('REFUND_UNAVAILABLE');
}
