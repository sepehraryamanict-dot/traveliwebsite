import {z} from 'zod';
export const operationVersion=z.number().int().min(0).max(2147483646);
const reason=z.string().trim().min(5).max(500);
export const operationCommand=z.object({expectedVersion:operationVersion,next:z.enum(['PROCESSING','PACKED','SHIPPED','DELIVERED','COMPLETED']),reason,carrier:z.string().trim().min(2).max(120).optional(),tracking:z.string().trim().min(3).max(120).optional(),evidence:z.string().trim().min(5).max(500).optional()}).strict().superRefine((value,ctx)=>{
 if(value.next==='SHIPPED'&&(!value.carrier||!value.tracking))ctx.addIssue({code:'custom',path:['tracking'],message:'Carrier and tracking are required'});
 if(value.next==='DELIVERED'&&!value.evidence)ctx.addIssue({code:'custom',path:['evidence'],message:'Delivery evidence is required'});
});
export const refundRequest=z.object({reason,expectedVersion:operationVersion.optional()}).strict();
export const refundReview=z.object({expectedVersion:operationVersion,decision:z.enum(['APPROVED','REJECTED']),reason}).strict();
/** Replaceable development policy, not an approved commercial return policy. */
export function refundEligibility(status:string,paymentStatus:string,fulfillment:string){
 if(!((status==='PAID'&&paymentStatus==='PAID')||paymentStatus==='REFUND_REQUIRED')||!['PAID','PROCESSING','PACKED'].includes(fulfillment))throw new Error('REFUND_INELIGIBLE');
}
export type RefundInstruction={refundId:string;orderId:string;amountMinor:string;currency:string;providerReference:string};
export type RefundResult=RefundInstruction&{eventId:string;outcome:'succeeded'};
export interface RefundProvider{readonly name:string;execute(input:RefundInstruction):Promise<{body:string;signature:string}>;verify(body:string,signature:string):RefundResult;}
