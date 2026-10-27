import type {PrismaClient} from '@prisma/client';
import type {PayoutRequest} from './payouts';
import type {RefundTransferRequest} from './refund-transfers';
import {createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {z} from 'zod';
import {canonicalJSON} from '../../partners/domain/publication';
import {partnerId} from '../../partners/domain/validation';
import {minor} from '../domain/money';
const base={jobId:partnerId,amountMinor:minor.refine(v=>BigInt(v)>0n),currency:z.string().regex(/^[A-Z]{3}$/)};
const input=z.union([z.object({...base,destinationReference:z.string().min(8).max(160).startsWith('TEST_ONLY-')}).strict(),z.object({...base,intentId:partnerId,originalReference:z.string().min(1).max(500)}).strict()]);
const sha=(v:string)=>createHash('sha256').update(v).digest('hex');
function gate(){if(process.env.NODE_ENV==='production')throw new Error('TEST_PROVIDER_FORBIDDEN');}
/** Durable local bank simulation, explicitly TEST_ONLY. A receipt is independently
 * committed before the caller reconciles it; restarting the worker cannot pay twice.
 * Original payment/destination references are hashed, never copied into its receipts. */
export class LocalProtectedProvider {
 readonly scope='TEST_ONLY' as const;readonly name='local-protected-transfer';
 constructor(private client:PrismaClient,private secret:string){gate();z.string().min(32).parse(secret);}
 private signed(payload:unknown){const raw=canonicalJSON(payload);return {raw,signature:createHmac('sha256',this.secret).update(raw).digest('hex')};}
 async request(command:PayoutRequest|RefundTransferRequest){
  gate();const c=input.parse(command),kind='intentId' in c?'REFUND':'PAYOUT',hash=sha(canonicalJSON(c));
  const common={jobId:c.jobId,eventId:sha('TEST_ONLY:'+kind+':'+c.jobId),amountMinor:c.amountMinor,currency:c.currency,outcome:'SUCCEEDED'};
  const proof='intentId' in c?{...common,intentId:c.intentId,referenceHash:sha(c.originalReference)}:{...common,destinationHash:sha(c.destinationReference)};
  await this.client.$executeRaw`INSERT INTO "ProtectedLabReceipt" (kind,"jobId","requestHash",payload) VALUES (${kind},${c.jobId},${hash},${JSON.stringify(proof)}::jsonb) ON CONFLICT DO NOTHING`;
  const found=await this.lookup(c);if(!found)throw new Error('RECONCILIATION_REQUIRED');return found;
 }
 async lookup(command:PayoutRequest|RefundTransferRequest){gate();const c=input.parse(command),kind='intentId' in c?'REFUND':'PAYOUT',hash=sha(canonicalJSON(c));const [row]=await this.client.$queryRaw<{requestHash:string;payload:unknown}[]>`SELECT "requestHash",payload FROM "ProtectedLabReceipt" WHERE kind=${kind} AND "jobId"=${c.jobId}`;if(!row)return null;if(row.requestHash!==hash)throw new Error('IDEMPOTENCY_CONFLICT');return this.signed(row.payload);}
 verify(raw:string,signature:string):unknown{gate();if(Buffer.byteLength(raw,'utf8')>16384)throw new Error('INVALID_PROOF');const expected=createHmac('sha256',this.secret).update(raw).digest('hex');if(!/^[a-f0-9]{64}$/.test(signature)||!timingSafeEqual(Buffer.from(signature),Buffer.from(expected)))throw new Error('FORBIDDEN');return JSON.parse(raw);}
}
