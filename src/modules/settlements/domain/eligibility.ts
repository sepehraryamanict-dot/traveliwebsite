import {z} from 'zod';
import {partnerId} from '../../partners/domain/validation';
import {amount,bounded,minor} from './money';
import {protectionPolicy} from './policy';

const currency=z.string().regex(/^[A-Z]{3}$/),date=z.iso.datetime(),scope=z.enum(['TEST_ONLY','REAL']);
const qualification=z.object({id:partnerId,version:z.number().int().positive(),partnerId,currency,approvedById:partnerId,approverActive:z.boolean(),active:z.boolean(),expiresAt:date,limitMinor:minor,committedMinor:minor}).strict();
const coverage=z.object({id:partnerId,revisionId:partnerId,partnerId,currency,scope,proofId:partnerId,fundedMinor:minor,committedMinor:minor,active:z.boolean(),expiresAt:date,source:z.string().trim().min(1).max(120)}).strict();
const input=z.object({allocationId:partnerId,partnerId,currency,requestedMinor:minor.refine(v=>BigInt(v)>0n),heldMinor:minor,availableMinor:minor,paymentVerified:z.boolean(),partnerActive:z.boolean(),ownerActive:z.boolean(),scope,destination:z.object({partnerId,revisionId:partnerId,active:z.boolean()}).strict().nullable(),carrierAcceptedAt:date.nullable(),deliveredAt:date.nullable(),qualification:qualification.nullable(),coverage:coverage.nullable()}).strict();
const contextInput=z.object({now:date,production:z.boolean(),eliUserId:partnerId.optional()}).strict();
/** Pure decision only, never payment authorization. Facts are internal, not a route DTO.
 * Caller must derive from current authoritative records under the shared order lock,
 * and atomically reserve both qualification capacity and actually funded coverage.
 * Rank, tracking strings and elapsed order age are deliberately not accepted inputs.
 */
export function payoutEligibility(raw:unknown,rawPolicy:unknown,rawContext:unknown){
 const f=input.parse(raw),p=protectionPolicy.parse(rawPolicy),context=contextInput.parse(rawContext),now=Date.parse(context.now),requested=amount(f.requestedMinor),unheld=bounded(amount(f.heldMinor)+amount(f.availableMinor)),blockers:string[]=[];
 if(f.currency!==p.currency)blockers.push('CURRENCY_MISMATCH');
 if(f.scope==='TEST_ONLY'&&context.production)blockers.push('TEST_POLICY_FORBIDDEN');
 if(f.scope==='REAL')blockers.push('REAL_PROVIDER_UNAVAILABLE');
 if(!f.paymentVerified)blockers.push('VERIFIED_PAYMENT_REQUIRED');
 if(!f.partnerActive||!f.ownerActive)blockers.push('PARTNER_UNAVAILABLE');
 if(!f.destination?.active||f.destination.partnerId!==f.partnerId)blockers.push('DESTINATION_REQUIRED');
 if(requested>unheld)blockers.push('INSUFFICIENT_OBLIGATION');
 let route:'NORMAL'|'EARLY'='NORMAL';
 if(f.deliveredAt!==null){
  const delivered=Date.parse(f.deliveredAt);
  if(delivered>now||(f.carrierAcceptedAt!==null&&delivered<Date.parse(f.carrierAcceptedAt)))blockers.push('INVALID_DELIVERY_TIME');
  else if(now-delivered<p.objectionMs)blockers.push('INSPECTION_PENDING');
 }else if(!p.earlyPayout)blockers.push('DELIVERY_REQUIRED');
 else {
  route='EARLY';
  if(!f.carrierAcceptedAt||Date.parse(f.carrierAcceptedAt)>now)blockers.push('DISPATCH_REQUIRED');
  const q=f.qualification,c=f.coverage;
  if(!q?.active||!q.approverActive||q.partnerId!==f.partnerId||q.currency!==f.currency||q.approvedById!==context.eliUserId||Date.parse(q.expiresAt)<=now)blockers.push('QUALIFICATION_REQUIRED');
  else if(amount(q.limitMinor)-amount(q.committedMinor)<requested)blockers.push('QUALIFICATION_LIMIT');
  if(!c?.active||c.partnerId!==f.partnerId||c.currency!==f.currency||c.scope!==f.scope||c.source!==p.recoverySource||Date.parse(c.expiresAt)<=now)blockers.push('FUNDED_COVERAGE_REQUIRED');
  else if(amount(c.fundedMinor)-amount(c.committedMinor)<requested)blockers.push('INSUFFICIENT_COVERAGE');
 }
 return {eligible:!blockers.length,route,amountMinor:blockers.length?'0':f.requestedMinor,blockers};
}
