import {Prisma,type PrismaClient} from '@prisma/client';
import {createHash,randomUUID} from 'node:crypto';
import {z} from 'zod';
import {assertEli} from '../../ratings/domain/editorial';
import {canonicalJSON} from '../../partners/domain/publication';
import {partnerId,expectedVersionInput,requestKeyInput} from '../../partners/domain/validation';

type Tx=Prisma.TransactionClient;
/** Call after locking actor and configured Eli in the global user-ID order.
 * A role string or even Eli identity alone is not a Finance grant.
 */
export async function requireFinance(tx:Tx,userId:string,eliUserId?:string){
 const actor=await tx.user.findUnique({where:{id:userId}});if(!actor||actor.deletedAt)throw new Error('AUTH_REQUIRED');
 const issuer=eliUserId?await tx.user.findUnique({where:{id:eliUserId}}):null;
 const [grant]=await tx.$queryRaw<{enabled:boolean;actorId:string}[]>`SELECT enabled,"actorId" FROM "FinanceAuthorityRevision" WHERE "userId"=${userId} ORDER BY version DESC LIMIT 1`;
 if(!issuer||issuer.deletedAt||!grant?.enabled||grant.actorId!==eliUserId)throw new Error('FINANCE_AUTHORITY_REQUIRED');
}
export class FinanceAuthority {
 constructor(private client:PrismaClient,private options:{eliUserId?:string}={}){}
 async set(actorId:string,userId:string,version:number,enabled:boolean,reason:string,key:string){
  partnerId.parse(actorId);partnerId.parse(userId);expectedVersionInput.parse(version);requestKeyInput.parse(key);z.boolean().parse(enabled);reason=z.string().trim().min(1).max(1000).parse(reason);
  const hash=createHash('sha256').update(canonicalJSON([userId,version,enabled,reason])).digest('hex');
  return this.client.$transaction(async tx=>{
   const ids=[...new Set([actorId,userId])].sort();await tx.$queryRaw(Prisma.sql`SELECT id FROM users WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR NO KEY UPDATE`);
   const actor=await tx.user.findUnique({where:{id:actorId}});if(!actor||actor.deletedAt)throw new Error('AUTH_REQUIRED');assertEli(actorId,this.options.eliUserId);
   const target=await tx.user.findUnique({where:{id:userId}});if(!target||target.deletedAt)throw new Error('USER_UNAVAILABLE');
   const [prior]=await tx.$queryRaw<{payloadHash:string;version:number;enabled:boolean}[]>`SELECT "payloadHash",version,enabled FROM "FinanceAuthorityRevision" WHERE "actorId"=${actorId} AND "requestKey"=${key}`;
   if(prior){if(prior.payloadHash!==hash)throw new Error('IDEMPOTENCY_CONFLICT');return {version:prior.version,enabled:prior.enabled};}
   const [current]=await tx.$queryRaw<{version:number}[]>`SELECT version FROM "FinanceAuthorityRevision" WHERE "userId"=${userId} ORDER BY version DESC LIMIT 1`;
   if((current?.version??0)!==version)throw new Error('CONFLICT');
   await tx.$executeRaw`INSERT INTO "FinanceAuthorityRevision" (id,"userId","actorId",version,enabled,reason,"requestKey","payloadHash") VALUES (${randomUUID()},${userId},${actorId},${version+1},${enabled},${reason},${key},${hash})`;
   await tx.auditEvent.create({data:{actorId,resourceId:userId,action:enabled?'settlements.finance.grant':'settlements.finance.revoke',metadata:{version:version+1}}});
   return {version:version+1,enabled};
  });
 }
 async check(userId:string){
  partnerId.parse(userId);return this.client.$transaction(async tx=>{
   const ids=[...new Set([userId,...(this.options.eliUserId?[this.options.eliUserId]:[])])].sort();
   await tx.$queryRaw(Prisma.sql`SELECT id FROM users WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR NO KEY UPDATE`);
   await requireFinance(tx,userId,this.options.eliUserId);return true;
  });
 }
}
