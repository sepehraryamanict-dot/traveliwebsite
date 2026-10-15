import {createHmac,timingSafeEqual} from 'node:crypto';
import {z} from 'zod';
import {money} from '../../payments/money';
import type {RefundInstruction,RefundProvider} from '../domain/operations';
const instruction=z.object({refundId:z.string().min(1).max(120),orderId:z.string().min(1).max(120),amountMinor:z.string().regex(/^[1-9]\d*$/).max(19),currency:z.string().regex(/^[A-Z]{3}$/),providerReference:z.string().min(1).max(200)}).strict();
const result=instruction.extend({eventId:z.string().min(1).max(200),outcome:z.literal('succeeded')});
export class LocalRefundProvider implements RefundProvider{
 readonly name='local';
 constructor(private secret:string){if(secret.length<32)throw new Error('INVALID_LOCAL_REFUND_SECRET');}
 private sign(body:string){return createHmac('sha256',this.secret).update(body).digest('hex');}
 async execute(input:RefundInstruction){
  if(process.env.NODE_ENV==='production'||process.env.PAYMENT_PROVIDER!=='local')throw new Error('LOCAL_REFUND_DISABLED');
  const parsed=instruction.parse(input);money(parsed.amountMinor,parsed.currency,parsed.currency);
  const body=JSON.stringify({...parsed,eventId:`local-refund:${parsed.refundId}`,outcome:'succeeded'});return {body,signature:this.sign(body)};
 }
 verify(body:string,signature:string){
  if(body.length>4096||!/^([a-f0-9]{64})$/.test(signature))throw new Error('FORBIDDEN');
  if(!timingSafeEqual(Buffer.from(this.sign(body),'hex'),Buffer.from(signature,'hex')))throw new Error('FORBIDDEN');
  const parsed=result.parse(JSON.parse(body));money(parsed.amountMinor,parsed.currency,parsed.currency);return parsed;
 }
}
