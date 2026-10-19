import {randomUUID} from 'node:crypto';
import {Prisma} from '@prisma/client';
export type PhotoTx=Prisma.TransactionClient;
export async function lockPhotoUsers(tx:PhotoTx,ids:string[]){
 const sorted=[...new Set(ids)].sort();if(sorted.length)await tx.$queryRaw(Prisma.sql`SELECT id FROM users WHERE id IN (${Prisma.join(sorted)}) ORDER BY id FOR NO KEY UPDATE`);
}
export async function photoActor(tx:PhotoTx,id:string,adminOnly=false,allowDeleted=false){
 await lockPhotoUsers(tx,[id]);const user=await tx.user.findUnique({where:{id},include:{roles:true}});
 if(!user||user.deletedAt&&!allowDeleted)throw new Error('AUTH_REQUIRED');
 if(adminOnly&&!user.roles.some(row=>['Admin','Super Admin'].includes(row.role)))throw new Error('FORBIDDEN');return user;
}
export async function lockPhotoOffer(tx:PhotoTx,id:string){await tx.$queryRaw`SELECT id FROM "PhotoOffer" WHERE id=${id} FOR UPDATE`;}
export async function photoAudit(tx:PhotoTx,actorId:string,action:string,resourceId:string,metadata:Prisma.InputJsonObject={}){
 await tx.auditEvent.create({data:{actorId,action,resourceId,metadata:{...metadata,requestId:randomUUID()}}});
}
