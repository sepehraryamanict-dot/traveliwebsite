import type {Prisma,PrismaClient} from '@prisma/client';import {z} from 'zod';import {subscriptionGrantsAccess} from '../membership/access';
const profileCommand=z.object({name:z.string().trim().min(1).max(120).regex(/^[^\u0000-\u001f\u007f]+$/u)}).strict();
export class AccountRepository{
 constructor(private client:PrismaClient,private clock:()=>Date=()=>new Date()){}
 private async owner(tx:Prisma.TransactionClient,id:string){await tx.$queryRaw`SELECT id FROM users WHERE id=${id} FOR NO KEY UPDATE`;const user=await tx.user.findUnique({where:{id},include:{roles:true}});if(!user||user.deletedAt)throw new Error('AUTH_REQUIRED');return user;}
 async read(userId:string){return this.client.$transaction(async tx=>{
  const user=await this.owner(tx,userId),now=this.clock();
  const subscriptions=await tx.subscription.findMany({where:{userId,OR:[{status:'ACTIVE',OR:[{expiresAt:null},{expiresAt:{gt:now}}]},{status:'PAST_DUE',graceUntil:{gt:now}}]},include:{planVersion:{include:{plan:true}},grants:{where:{userId}}},orderBy:[{createdAt:'desc'},{id:'desc'}]});
  const current=subscriptions.filter(row=>subscriptionGrantsAccess(row,now));const [physicalOrders,photoOrders,activeLicenses]=await Promise.all([tx.physicalOrder.count({where:{userId}}),tx.photoOrder.count({where:{userId}}),tx.photoLicense.count({where:{userId,status:'ACTIVE'}})]);
  return {profile:{id:user.id,name:user.name,email:user.email},isAdmin:user.roles.some(role=>['Admin','Super Admin'].includes(role.role)),counts:{physicalOrders,photoOrders,activeLicenses},entitlements:[...new Set(current.flatMap(row=>row.grants.map(grant=>grant.entitlementCode)))].sort(),memberships:current.map(row=>({id:row.id,name:row.planVersion.plan.name,status:row.status,expiresAt:row.expiresAt?.toISOString()??null,graceUntil:row.graceUntil?.toISOString()??null,orderId:row.orderId}))};
 });}
 async update(userId:string,input:unknown){const command=profileCommand.parse(input);return this.client.$transaction(async tx=>{
  await this.owner(tx,userId);const user=await tx.user.update({where:{id:userId},data:{name:command.name}});await tx.auditEvent.create({data:{actorId:userId,resourceId:userId,action:'account.profile.updated',metadata:{fields:['name']}}});return {id:user.id,name:user.name,email:user.email};
 });}
}
