import {ZodError} from 'zod';
import {shippingAddress} from '../domain/checkout';
import {correlationId,logEvent} from '../../../lib/observability/logging';
export const shippingFields=['recipient','phone','city','address','postalCode','countryCode'] as const;
export type CheckoutFormState={status:'idle'|'success'|'error';submittedDigest?:string;code?:'VALIDATION'|'CONFLICT'|'UNAVAILABLE'|'UNKNOWN';values?:Partial<Record<typeof shippingFields[number],string>>};
export function checkoutFields(data:FormData,shipping=true){
 const values:Record<string,unknown>=Object.create(null);
 for(const [key,value] of data){if(key.startsWith('$ACTION_'))continue;if(!shipping||!shippingFields.includes(key as typeof shippingFields[number])||Object.hasOwn(values,key))throw new ZodError([{code:'custom',path:[key],message:'Unknown or duplicate field'}]);values[key]=value;}
 return shipping?shippingAddress.parse(values):undefined;
}
export function checkoutError(error:unknown,data:FormData,operation:'confirm'|'cancel'|'simulate'):CheckoutFormState{
 const message=error instanceof Error?error.message:'';
 const code=error instanceof ZodError?'VALIDATION':['CONFLICT','IDEMPOTENCY_CONFLICT'].includes(message)?'CONFLICT':['PROTECTED_CART_MIXED','PROTECTED_CHECKOUT_UNAVAILABLE','NOT_FOUND','NOT_SELLABLE','INSUFFICIENT_STOCK','EMPTY_CART','LOCAL_PAYMENT_DISABLED','INVALID_TRANSITION'].includes(message)?'UNAVAILABLE':'UNKNOWN';
 if(code==='UNKNOWN')logEvent('error','physical_checkout.action_failed',{operation,requestId:correlationId(null)});
 const values=Object.fromEntries(shippingFields.map(key=>[key,typeof data.get(key)==='string'?(data.get(key) as string).slice(0,500):'']));return {status:'error',code,values};
}
