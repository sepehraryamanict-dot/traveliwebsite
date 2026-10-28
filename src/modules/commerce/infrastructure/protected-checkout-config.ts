import type {Prisma,PrismaClient} from '@prisma/client';
import {partnerId} from '../../partners/domain/validation';
import {protectionPolicy} from '../../settlements/domain/policy';
/** Explicit server-selected TEST_ONLY policy. No latest-policy/default selection. */
export async function protectedCheckoutConfig(client:PrismaClient|Prisma.TransactionClient){
 if(process.env.NODE_ENV==='production'||process.env.PROTECTED_COMMERCE_LAB!=='enabled'||process.env.PAYMENT_PROVIDER!=='local')return null;
 const id=partnerId.safeParse(process.env.PROTECTED_CHECKOUT_POLICY_ID);if(!id.success)return null;
 const [ready]=await client.$queryRaw<{ready:boolean}[]>`SELECT to_regclass('"ProtectionPolicyRevision"') IS NOT NULL AS ready`;if(!ready.ready)return null;
 const [row]=await client.$queryRaw<{state:string;scope:string;definition:unknown}[]>`SELECT state,scope,definition FROM "ProtectionPolicyRevision" WHERE id=${id.data}`;
 if(!row||row.state!=='ACTIVE'||row.scope!=='TEST_ONLY')return null;const parsed=protectionPolicy.safeParse(row.definition);return parsed.success?{id:id.data,policy:parsed.data}:null;
}
